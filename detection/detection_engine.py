import cv2
import numpy as np
import time
import torch
import ultralytics.nn.tasks # Import ultralytics.nn.tasks for monkey-patching
import logging

# Monkey-patch torch_safe_load to force weights_only=False
# This is a workaround for PyTorch 2.6+ security features conflicting with YOLOv8 model loading.
# Only apply if you trust the source of your YOLOv8 models.
original_torch_safe_load = ultralytics.nn.tasks.torch_safe_load

def custom_torch_safe_load(weight):
    if isinstance(weight, str) and (weight.endswith('.pt') or weight.endswith('.pth')):
        try:
            # Attempt to load with weights_only=False
            ckpt, w = torch.load(weight, map_location='cpu', weights_only=False), weight
            return ckpt, w
        except Exception as e:
            # If it still fails, fall back to original behavior (which might still fail)
            logging.warning(f"Custom torch_safe_load with weights_only=False failed: {e}. Falling back to original loader.")
            return original_torch_safe_load(weight)
    return original_torch_safe_load(weight)

ultralytics.nn.tasks.torch_safe_load = custom_torch_safe_load

from ultralytics import YOLO
from collections import defaultdict, deque
from datetime import datetime
import threading
import logging
from typing import List, Dict, Tuple
import requests

class DetectionEngine:
    def __init__(self, model_path="models/yolov8n.pt", config: dict = None):
        self.logger = logging.getLogger("DetectionEngine")
        
        
        if config is None:
            self.logger.error("DetectionEngine initialized without a config dictionary.")
            raise ValueError("Configuration dictionary must be provided to DetectionEngine.")
        
        self.config = config
        
        # Load model
        self.logger.info("Loading YOLO model...")
        self.model = YOLO(model_path)
        self.model.fuse()  # Fuse layers for faster inference
        self.class_names = self.model.names
        
        self.detection_config = self.config['detection_settings']
        self.video_config = self.config['video_settings']
        backend_conf = self.config.get('api', {}) # Use 'api' from main config
        self.backend_url = f"http://{backend_conf.get('host', 'localhost')}:{backend_conf.get('port', 4002)}"

        # State management
        self.incidents = defaultdict(dict)
        self.alert_cooldowns = defaultdict(float)
        self.frame_counters = defaultdict(int)
        
        # Performance tracking
        self.inference_times = deque(maxlen=100)
        self.frame_times = deque(maxlen=100)
        
        # Thread pool for async processing
        self.thread_pool = []
        self.max_workers = 4
        
        self.logger.info("Detection engine initialized")
    
    def preprocess_frame(self, frame: np.ndarray, target_size=640) -> np.ndarray:
        """Optimized frame preprocessing"""
        if frame is None or frame.size == 0:
            return None
        
        # Resize for faster inference while maintaining aspect ratio
        h, w = frame.shape[:2]
        scale = target_size / max(h, w)
        if scale != 1:
            new_w, new_h = int(w * scale), int(h * scale)
            frame = cv2.resize(frame, (new_w, new_h), interpolation=cv2.INTER_LINEAR)
        
        # Convert color space if needed
        if len(frame.shape) == 2:
            frame = cv2.cvtColor(frame, cv2.COLOR_GRAY2BGR)
        
        return frame
    
    def detect_objects(self, frame: np.ndarray, camera_id: str = "") -> Tuple[np.ndarray, List[Dict]]:
        """Perform object detection with timing"""
        start_time = time.time()
        
        if frame is None:
            return frame, []
        
        # Preprocess
        processed_frame = self.preprocess_frame(frame)
        
        # Run inference
        try:
            results = self.model(
                processed_frame,
                imgsz=640,
                conf=self.detection_config['confidence_threshold'],
                iou=self.detection_config['iou_threshold'],
                half=False,  # Disable half precision for stability
                device='cpu',  # Change to 'cuda:0' if GPU available
                verbose=False,
                max_det=50  # Limit detections for speed
            )
        except Exception as e:
            self.logger.error(f"Inference error: {e}")
            return frame, []
        
        inference_time = time.time() - start_time
        self.inference_times.append(inference_time)
        
        # Process results
        detections = []
        dangerous_detections = []
        
        if results and len(results) > 0:
            boxes = results[0].boxes
            if boxes is not None:
                for box in boxes:
                    cls_id = int(box.cls[0])
                    conf = float(box.conf[0])
                    
                    # Check if it's a dangerous class
                    is_dangerous = cls_id in self.detection_config['danger_classes']
                    
                    # Get bounding box
                    bbox = box.xyxy[0].cpu().numpy().astype(int).tolist()
                    
                    detection = {
                        'class_id': cls_id,
                        'class_name': self.class_names[cls_id],
                        'confidence': conf,
                        'bbox': bbox,
                        'dangerous': is_dangerous,
                        'timestamp': datetime.utcnow().isoformat(),
                        'camera_id': camera_id
                    }
                    
                    detections.append(detection)
                    if is_dangerous:
                        dangerous_detections.append(detection)
        
        # Annotate frame
        annotated_frame = results[0].plot() if results else frame
        
        # Add performance overlay
        fps = 1.0 / inference_time if inference_time > 0 else 0
        cv2.putText(
            annotated_frame,
            f"FPS: {fps:.1f} | Det: {len(detections)} | Danger: {len(dangerous_detections)}",
            (10, 30),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.7,
            (0, 255, 0),
            2
        )
        
        return annotated_frame, dangerous_detections
    
    def check_danger_zone(self, detection: Dict, danger_zones: List) -> bool:
        """Check if detection is in a danger zone"""
        if not danger_zones:
            return True  # No zones defined, consider all areas dangerous
        
        bbox = detection['bbox']
        x_center = (bbox[0] + bbox[2]) / 2
        y_center = (bbox[1] + bbox[3]) / 2
        
        for zone in danger_zones:
            polygon = np.array(zone['polygon'])
            # Simple point-in-polygon check
            if cv2.pointPolygonTest(polygon, (x_center, y_center), False) >= 0:
                return True
        
        return False
    
    def manage_incident(self, camera_id: str, detections: List[Dict], timestamp: str):
        """Manage incident tracking and alerting"""
        if not detections:
            # No detections, check for incident timeout
            if camera_id in self.incidents and self.incidents[camera_id]:
                last_detection = self.incidents[camera_id].get('last_detection', 0)
                if time.time() - last_detection > self.detection_config['incident_timeout']:
                    # Incident ended
                    self.finalize_incident(camera_id)
            return
        
        # Update or create incident
        current_time = time.time()
        
        if camera_id not in self.incidents or not self.incidents[camera_id]:
            # New incident
            self.incidents[camera_id] = {
                'start_time': timestamp,
                'last_detection': current_time,
                'detections': detections,
                'frames': [],
                'alert_sent': False
            }
            self.logger.info(f"New incident started on camera {camera_id}")
        else:
            # Update existing incident
            self.incidents[camera_id]['last_detection'] = current_time
            self.incidents[camera_id]['detections'].extend(detections)
            
            # Check if we should send alert
            if not self.incidents[camera_id]['alert_sent']:
                if current_time - self.alert_cooldowns.get(camera_id, 0) > self.detection_config['alert_cooldown']:
                    self.send_alert(camera_id)
    
    def finalize_incident(self, camera_id: str):
        """Finalize and report completed incident"""
        if camera_id in self.incidents:
            incident = self.incidents[camera_id]
            
            # Generate incident report
            report = {
                'camera_id': camera_id,
                'start_time': incident['start_time'],
                'end_time': datetime.utcnow().isoformat(),
                'duration': time.time() - datetime.fromisoformat(incident['start_time']).timestamp(),
                'total_detections': len(incident['detections']),
                'dangerous_objects': self._summarize_detections(incident['detections'])
            }
            
            # Save video if frames collected
            if incident['frames']:
                self.save_incident_video(camera_id, incident['frames'])
            
            # Clear incident
            del self.incidents[camera_id]
            
            self.logger.info(f"Incident finalized on camera {camera_id}: {report}")
    
    def _summarize_detections(self, detections: List[Dict]) -> Dict:
        """Summarize detection counts by class"""
        summary = defaultdict(int)
        for det in detections:
            summary[det['class_name']] += 1
        return dict(summary)
    
    def save_incident_video(self, camera_id: str, frames: List[np.ndarray]):
        """Save incident video asynchronously"""
        if not frames:
            return
        
        def save_task():
            try:
                timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
                filename = f"incident_{camera_id}_{timestamp}.mp4"
                
                h, w = frames[0].shape[:2]
                fourcc = cv2.VideoWriter_fourcc(*self.video_config['codec'])
                out = cv2.VideoWriter(
                    f"storage/videos/{filename}",
                    fourcc,
                    self.video_config['fps'],
                    (w, h)
                )
                
                for frame in frames:
                    out.write(frame)
                out.release()
                
                self.logger.info(f"Saved incident video: {filename}")
                
            except Exception as e:
                self.logger.error(f"Failed to save video: {e}")
        
        # Run in background thread
        thread = threading.Thread(target=save_task, daemon=True)
        thread.start()
    
    def _send_alert_task(self, payload: Dict):
        """Task to send alert data to the backend API."""
        try:
            api_url = f"{self.backend_url}/api/alerts"
            response = requests.post(api_url, json=payload, timeout=10)
            
            if response.status_code == 200:
                self.logger.info(
                    f"Successfully sent alert to backend for camera {payload.get('camera_id')}. "
                    f"Incident ID: {response.json().get('generated_incident_id')}"
                )
            else:
                self.logger.error(
                    f"Failed to send alert for camera {payload.get('camera_id')}. "
                    f"Status: {response.status_code}, Response: {response.text}"
                )
        except requests.exceptions.RequestException as e:
            self.logger.error(f"Error sending alert to backend: {e}")

    def send_alert(self, camera_id: str):
        """Constructs and sends an alert to the backend in a non-blocking way."""
        incident = self.incidents.get(camera_id)
        if not incident:
            return

        self.alert_cooldowns[camera_id] = time.time()
        self.incidents[camera_id]['alert_sent'] = True
        
        # Summarize detections and calculate danger level
        objects_detected = self._summarize_detections(incident['detections'])
        danger_level = min(10, len(objects_detected) + sum(d.get('confidence', 0.5) for d in incident['detections']))

        self.logger.warning(
            f"ALERT: Dangerous detection on camera {camera_id}. "
            f"Objects: {list(objects_detected.keys())}, Danger: {danger_level:.1f}"
        )

        # Prepare payload for backend
        payload = {
            'camera_id': camera_id,
            'timestamp': incident['start_time'],
            'objects_detected': incident['detections'],
            'danger_level': danger_level,
            'gemini_analysis': "Analysis pending...", # Placeholder for potential future AI analysis
            'metadata': {
                'detection_confidence': self.detection_config['confidence_threshold'],
                'incident_trigger_time': time.time()
            }
        }
        
        # Send in a separate thread to not block the detection loop
        thread = threading.Thread(target=self._send_alert_task, args=(payload,), daemon=True)
        thread.start()