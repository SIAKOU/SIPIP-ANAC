#!/usr/bin/env python3
"""
SIPIP - Système Intelligent de Prévention des Incursions sur Piste
Version Professionnelle Multi-Caméras avec IA
"""

import os
import sys
import json
import time
import threading
import logging
from datetime import datetime
from typing import Dict, List
import cv2
import yaml # Added for YAML processing

# Add parent directory to path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from detection.camera_manager import CameraManager
from detection.detection_engine import DetectionEngine
from detection.gemini_agent import GeminiAgent

class SIPIPSystem:
    def __init__(self, main_config_path="config/config.yaml", camera_config_path="config/cameras.json"):
        # Setup logging
        self.setup_logging()
        self.logger = logging.getLogger("SIPIP")
        
        # Load main configuration
        self.main_config_path = main_config_path
        self.camera_config_path = camera_config_path
        self.load_main_config()
        
        # Initialize components
        self.logger.info("Initializing SIPIP System...")
        
        # Camera Manager
        self.camera_manager = CameraManager(self.camera_config_path)
        
        # Detection Engine
        self.detection_engine = DetectionEngine(
            model_path=self.config['detection_settings']['model'],
            config=self.config # Pass the entire main config to DetectionEngine
        )
        
        # Gemini AI Agent
        gemini_key = self.config.get('ai', {}).get('gemini_api_key', '')
        if gemini_key:
            ai_config_for_gemini = self.config.get('ai', {})
            self.ai_agent = GeminiAgent(gemini_key, ai_config_for_gemini) # Pass the entire ai config to GeminiAgent
            self.logger.info("AI Agent initialized")
        else:
            self.ai_agent = None
            self.logger.warning("Gemini API key not found, AI features disabled")
        
        # System state
        self.running = False
        self.processing_threads = {}
        # Make sure 'backend' key exists before trying to access it
        backend_host = self.config.get('api', {}).get('host', 'localhost')
        backend_port = self.config.get('api', {}).get('port', 4002)
        self.backend_url = f"http://{backend_host}:{backend_port}"
        
        self.logger.info("SIPIP System initialized successfully")
    
    def setup_logging(self):
        """Setup comprehensive logging"""
        log_dir = "storage/logs"
        os.makedirs(log_dir, exist_ok=True)
        
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        
        logging.basicConfig(
            level=logging.INFO,
            format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
            handlers=[
                logging.FileHandler(f'{log_dir}/sipip_{timestamp}.log'),
                logging.StreamHandler(sys.stdout)
            ]
        )
    
    def load_main_config(self):
        """Load main system configuration from YAML"""
        try:
            with open(self.main_config_path, 'r') as f:
                self.config = yaml.safe_load(f)
            self.logger.info(f"Main configuration loaded from {self.main_config_path}")
        except Exception as e:
            self.logger.error(f"Failed to load main config: {e}")
            sys.exit(1)
    
    def process_camera(self, camera_id: str):
        """Main processing loop for a camera"""
        self.logger.info(f"Starting processing for camera {camera_id}")
        
        frame_skip = self.config['detection_settings'].get('frame_skip', 2)
        frame_counter = 0
        
        while self.running:
            try:
                # Get frame from camera manager
                frame = self.camera_manager.get_frame(camera_id, timeout=0.1)
                if frame is None:
                    time.sleep(0.01)
                    continue
                
                # Skip frames if configured
                frame_counter += 1
                if frame_counter % frame_skip != 0:
                    continue
                
                # Perform detection
                start_time = time.time()
                annotated_frame, detections = self.detection_engine.detect_objects(frame, camera_id)
                processing_time = time.time() - start_time
                
                # Manage incident
                timestamp = datetime.utcnow().isoformat()
                self.detection_engine.manage_incident(camera_id, detections, timestamp)
                
                # Send to backend (async)
                if detections:
                    self.send_to_backend(camera_id, annotated_frame, detections, timestamp)
                
                # Display locally
                self.display_frame(camera_id, annotated_frame)
                
                # Performance logging
                if frame_counter % 100 == 0:
                    fps = 1.0 / processing_time if processing_time > 0 else 0
                    self.logger.debug(f"Camera {camera_id}: {fps:.1f} FPS, {len(detections)} detections")
                
                # Check for exit
                if cv2.waitKey(1) & 0xFF == ord('q'):
                    self.running = False
                    break
                    
            except Exception as e:
                self.logger.error(f"Error processing camera {camera_id}: {e}")
                time.sleep(1)
        
        self.logger.info(f"Stopped processing for camera {camera_id}")
    
    def send_to_backend(self, camera_id: str, frame: cv2.Mat, detections: List[Dict], timestamp: str):
        """Send detection data to backend"""
        # This would be implemented with your backend API
        # For now, just log
        if detections:
            self.logger.info(f"Backend: Camera {camera_id} - {len(detections)} detections at {timestamp}")
    
    def display_frame(self, camera_id: str, frame: cv2.Mat):
        """Display frame locally"""
        cv2.imshow(f"SIPIP - {camera_id}", frame)
    
    def start_chat_interface(self):
        """Start interactive chat interface"""
        if not self.ai_agent:
            self.logger.error("AI Agent not available for chat")
            return
        
        print("\n" + "="*50)
        print("SIPIP AI Chat Interface")
        print("Commands: 'quit', 'search <object>', 'report <start> <end>', 'status'")
        print("="*50)
        
        while self.running:
            try:
                query = input("\nQuery: ").strip()
                
                if query.lower() == 'quit':
                    break
                elif query.lower() == 'status':
                    status = self.camera_manager.get_camera_status()
                    print("\nCamera Status:")
                    for cam, stats in status.items():
                        print(f"  {cam}: Connected={stats['connected']}, Queue={stats['queue_size']}")
                elif query.lower().startswith('search '):
                    object_name = query[7:].strip()
                    results = self.ai_agent.search_objects(object_name)
                    print(f"\nSearch results for '{object_name}':")
                    for result in results[:5]:  # Show top 5
                        print(f"  - {result['timestamp']}: {result['object']} on {result['camera']}")
                elif query.lower().startswith('report '):
                    # Parse report query
                    parts = query.split()
                    if len(parts) >= 3:
                        report = self.ai_agent.generate_report(parts[1], parts[2])
                        print(f"\nReport: {json.dumps(report, indent=2)}")
                    else:
                        print("Usage: report <start_time> <end_time>")
                else:
                    # General chat query
                    context = {
                        'cameras': list(self.camera_manager.cameras.keys()),
                        'active_incidents': len(self.detection_engine.incidents),
                        'system_status': 'running' if self.running else 'stopped'
                    }
                    response = self.ai_agent.chat_query(query, context)
                    print(f"\nAI: {response}")
                    
            except KeyboardInterrupt:
                break
            except Exception as e:
                print(f"Error: {e}")
    
    def start(self):
        """Start the entire SIPIP system"""
        self.logger.info("Starting SIPIP System...")
        self.running = True
        
        try:
            # Start camera manager
            self.camera_manager.start_all()
            time.sleep(2)  # Let cameras initialize
            
            # Start processing threads for each camera
            for camera_id in self.camera_manager.cameras.keys():
                thread = threading.Thread(
                    target=self.process_camera,
                    args=(camera_id,),
                    daemon=True,
                    name=f"Process-{camera_id}"
                )
                self.processing_threads[camera_id] = thread
                thread.start()
                self.logger.info(f"Started processing thread for {camera_id}")
            
            # Start chat interface in separate thread
            if self.ai_agent:
                chat_thread = threading.Thread(
                    target=self.start_chat_interface,
                    daemon=True
                )
                chat_thread.start()
            
            # Main monitoring loop
            self.monitor_system()
            
        except KeyboardInterrupt:
            self.logger.info("Interrupted by user")
        except Exception as e:
            self.logger.error(f"System error: {e}")
        finally:
            self.stop()
    
    def monitor_system(self):
        """Monitor system health and performance"""
        while self.running:
            try:
                # Log system status periodically
                status = self.camera_manager.get_camera_status()
                active_cameras = sum(1 for s in status.values() if s['connected'])
                
                self.logger.info(
                    f"System Status: {active_cameras}/{len(status)} cameras active, "
                    f"{len(self.detection_engine.incidents)} active incidents"
                )
                
                # Check for system issues
                for camera_id, stats in status.items():
                    if not stats['connected']:
                        self.logger.warning(f"Camera {camera_id} is disconnected")
                
                time.sleep(10)  # Check every 10 seconds
                
            except Exception as e:
                self.logger.error(f"Monitor error: {e}")
                time.sleep(5)
    
    def stop(self):
        """Stop the entire SIPIP system"""
        self.logger.info("Stopping SIPIP System...")
        self.running = False
        
        # Stop camera manager
        self.camera_manager.stop_all()
        
        # Wait for processing threads
        for camera_id, thread in self.processing_threads.items():
            thread.join(timeout=2)
            self.logger.info(f"Processing thread {camera_id} stopped")
        
        # Close all OpenCV windows
        cv2.destroyAllWindows()
        
        self.logger.info("SIPIP System stopped successfully")

def main():
    """Main entry point"""
    print("""
    ╔══════════════════════════════════════════╗
    ║    SIPIP - Système de Sécurité Aéroport  ║
    ║    Version Professionnelle Multi-Cam     ║
    ╚══════════════════════════════════════════╝
    """)
    
    # Check for config files
    main_config_path = "config/config.yaml"
    camera_config_path = "config/cameras.json"
    
    if not os.path.exists(main_config_path):
        print(f"❌ Main configuration file not found: {main_config_path}")
        print("Please create config/config.yaml")
        return
        
    if not os.path.exists(camera_config_path):
        print(f"❌ Camera configuration file not found: {camera_config_path}")
        print("Please create config/cameras.json")
        return
    
    # Create storage directories
    for directory in ["storage/videos", "storage/snapshots", "storage/logs", "models"]:
        os.makedirs(directory, exist_ok=True)
    
    # Initialize and start system
    system = SIPIPSystem(main_config_path, camera_config_path)
    
    try:
        system.start()
    except KeyboardInterrupt:
        print("\n🛑 Arrêt demandé par l'utilisateur")
    except Exception as e:
        print(f"❌ Erreur système: {e}")
    finally:
        system.stop()

if __name__ == "__main__":
    main()