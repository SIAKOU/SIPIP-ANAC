import cv2
import time
import threading
import queue
import numpy as np
from dataclasses import dataclass
from typing import Dict, List, Optional, Tuple
import json
from datetime import datetime

@dataclass
class CameraConfig:
    id: str
    name: str
    type: str
    url: str
    http_url: Optional[str] = None
    location: str = ""
    enabled: bool = True
    priority: int = 1
    danger_zones: List[Dict] = None
    
    def __post_init__(self):
        if self.danger_zones is None:
            self.danger_zones = []

import logging

class CameraManager:
    def __init__(self, config_path="config/cameras.json"):
        self.setup_logging()
        self.cameras: Dict[str, CameraConfig] = {}
        self.captures: Dict[str, cv2.VideoCapture] = {}
        self.frame_queues: Dict[str, queue.Queue] = {}
        self.running = False
        self.threads: Dict[str, threading.Thread] = {}
        self.load_config(config_path)
        
    def setup_logging(self):
        logging.basicConfig(
            level=logging.INFO,
            format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
            handlers=[
                logging.FileHandler(f'logs/camera_manager_{datetime.now().strftime("%Y%m%d")}.log'),
                logging.StreamHandler()
            ]
        )
        self.logger = logging.getLogger("CameraManager")
    
    def load_config(self, config_path):
        try:
            with open(config_path, 'r') as f:
                config = json.load(f)
            
            for cam_config in config['cameras']:
                if cam_config['enabled']:
                    camera = CameraConfig(**cam_config)
                    self.cameras[camera.id] = camera
                    self.frame_queues[camera.id] = queue.Queue(maxsize=10)
                    
            self.logger.info(f"Loaded {len(self.cameras)} enabled cameras")
            
        except Exception as e:
            self.logger.error(f"Failed to load config: {e}")
    
    def open_camera(self, camera: CameraConfig) -> Optional[cv2.VideoCapture]:
        """Try multiple methods to open camera"""
        sources = []
        
        if camera.type == "rtsp" and camera.url:
            sources.append(camera.url)
        
        if camera.http_url:
            sources.append(camera.http_url)
        
        for source in sources:
            try:
                self.logger.info(f"Trying to open {camera.id} with source: {source}")
                
                # Set optimized parameters for stability (RTSP only)
                if camera.type == "rtsp":
                    final_source = f"{source}?rtsp_transport=tcp&buffer_size=1048576&max_delay=5000000"
                    self.logger.info(f"Attempting to open RTSP camera {camera.id} with source: {final_source}")
                    cap = cv2.VideoCapture(final_source, cv2.CAP_FFMPEG) # Explicitly use FFMPEG backend
                    cap.set(cv2.CAP_PROP_BUFFERSIZE, 3)
                else:
                    self.logger.info(f"Attempting to open camera {camera.id} with source: {source}")
                    cap = cv2.VideoCapture(source)
                
                # Test connection
                for i in range(3):
                    ret, frame = cap.read()
                    self.logger.info(f"Camera {camera.id} test read {i+1}: ret={ret}, frame is None={frame is None}")
                    if ret and frame is not None:
                        self.logger.info(f"Successfully opened {camera.id}")
                        return cap
                    time.sleep(0.5) # Increased sleep for initial connection test
                
                self.logger.warning(f"Connection test failed for {camera.id}. cap.isOpened()={cap.isOpened()}")
                cap.release()
                
            except Exception as e:
                self.logger.warning(f"Failed to open {camera.id} with {source}: {e}")
                continue
        
        self.logger.error(f"All sources failed for {camera.id}")
        return None
    
    def capture_thread(self, camera_id: str):
        """Thread for continuous frame capture"""
        camera = self.cameras[camera_id]
        reconnect_attempts = 0
        max_reconnect = 5
        
        while self.running and reconnect_attempts < max_reconnect:
            try:
                cap = self.open_camera(camera)
                if cap is None:
                    reconnect_attempts += 1
                    self.logger.warning(f"Camera {camera_id}: Failed to open, attempt {reconnect_attempts}/{max_reconnect}. Retrying in {2 ** reconnect_attempts} seconds.")
                    time.sleep(2 ** reconnect_attempts)  # Exponential backoff
                    continue
                
                self.captures[camera_id] = cap
                reconnect_attempts = 0
                self.logger.info(f"Camera {camera_id}: Capture loop started.")
                
                # Main capture loop
                while self.running and cap.isOpened():
                    ret, frame = cap.read()
                    if not ret:
                        self.logger.warning(f"Camera {camera_id} lost connection or failed to read frame. ret={ret}, cap.isOpened()={cap.isOpened()}")
                        break
                    
                    # Put frame in queue (non-blocking)
                    try:
                        self.frame_queues[camera_id].put_nowait(frame)
                    except queue.Full:
                        # Drop oldest frame
                        try:
                            self.frame_queues[camera_id].get_nowait()
                            self.frame_queues[camera_id].put_nowait(frame)
                        except queue.Full: # Catch if still full after dropping
                            self.logger.warning(f"Camera {camera_id}: Frame queue full, dropping new frame.")
                            pass
                    
                    # Small sleep to prevent CPU overload
                    time.sleep(0.001)
                
                self.logger.info(f"Camera {camera_id}: Releasing capture object.")
                cap.release()
                if camera_id in self.captures:
                    del self.captures[camera_id]
                
            except Exception as e:
                self.logger.error(f"Error in capture thread {camera_id}: {e}")
                time.sleep(1)
    
    def get_frame(self, camera_id: str, timeout=0.1) -> Optional[np.ndarray]:
        """Get latest frame from camera"""
        if camera_id not in self.frame_queues:
            return None
        
        try:
            return self.frame_queues[camera_id].get(timeout=timeout)
        except queue.Empty:
            return None
    
    def start_all(self):
        """Start all camera threads"""
        self.running = True
        for camera_id in self.cameras.keys():
            thread = threading.Thread(
                target=self.capture_thread,
                args=(camera_id,),
                daemon=True,
                name=f"Cam-{camera_id}"
            )
            self.threads[camera_id] = thread
            thread.start()
            self.logger.info(f"Started thread for camera {camera_id}")
    
    def stop_all(self):
        """Stop all camera threads"""
        self.running = False
        for camera_id, cap in self.captures.items():
            try:
                cap.release()
            except:
                pass
        
        for thread in self.threads.values():
            thread.join(timeout=2)
        
        self.logger.info("All camera threads stopped")
    
    def get_camera_status(self) -> Dict:
        """Get status of all cameras"""
        status = {}
        for camera_id, cap in self.captures.items():
            status[camera_id] = {
                'connected': cap.isOpened() if cap else False,
                'queue_size': self.frame_queues[camera_id].qsize(),
                'fps': cap.get(cv2.CAP_PROP_FPS) if cap else 0
            }
        return status