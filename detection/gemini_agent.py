import google.generativeai as genai
import os
import json
from typing import List, Dict, Optional
from datetime import datetime
import base64
import cv2
import numpy as np
from PIL import Image
import io
import logging

class GeminiAgent:
    def __init__(self, api_key: str, ai_config: Dict): # Accept ai_config directly
        self.logger = logging.getLogger("GeminiAgent")
        
        # Configure Gemini
        genai.configure(api_key=api_key)
        
        # Load models from ai_config
        vision_model_name = ai_config.get('gemini_vision_model', 'gemini-pro-vision')
        text_model_name = ai_config.get('gemini_text_model', 'gemini-pro')
        
        self.logger.info(f"AI Config received by GeminiAgent: {ai_config}")
        self.logger.info(f"Initializing vision model with: {vision_model_name}")
        self.logger.info(f"Initializing text model with: {text_model_name}")

        self.vision_model = genai.GenerativeModel(vision_model_name)
        self.text_model = genai.GenerativeModel(text_model_name)
        
        # Load configuration from ai_config
        # ai_config = self.config.get('ai_agent', {}) # This line is no longer needed
        self.enable_chatbot = ai_config.get('enable_chatbot', True)
        self.enable_object_search = ai_config.get('enable_object_search', True)
        self.max_history = ai_config.get('max_history', 50)
        
        # Chat history
        self.chat_history = []
        self.search_history = []
        
        # System prompts
        self.system_prompt = """
        Tu es un agent IA spécialisé dans la sécurité aéroportuaire SIPIP.
        Tu analysés les incursions sur les pistes, les voies de circulation et les zones sécurisées.
        
        Rôles:
        1. Analyser des images/vidéos de détection d'objets
        2. Répondre aux questions sur les incidents
        3. Rechercher des objets spécifiques dans l'historique
        4. Fournir des rapports de synthèse
        
        Tu dois être concis, précis et orienté sécurité.
        """
        
        self.logger.info("Gemini Agent initialized")
    
    def analyze_incident(self, frames: List[np.ndarray], detections: List[Dict]) -> Dict:
        """Analyze incident with Gemini Vision"""
        if not frames or not self.enable_chatbot:
            return {"analysis": "No frames provided or chatbot disabled"}
        
        try:
            # Prepare images
            images = []
            for i, frame in enumerate(frames[:3]):  # Limit to 3 frames
                _, buffer = cv2.imencode('.jpg', frame)
                img_bytes = buffer.tobytes()
                images.append(Image.open(io.BytesIO(img_bytes)))
            
            # Prepare detection summary
            detection_summary = self._create_detection_summary(detections)
            
            # Create prompt
            prompt = f"""
            Analyse de sécurité aéroportuaire - Système SIPIP
            
            Résumé des détections:
            {detection_summary}
            
            Instructions:
            1. Identifie tous les objets/entités dans les images
            2. Évalue le niveau de danger (1-10)
            3. Identifie la zone de l'incident (piste, taxiway, aire de trafic)
            4. Recommande des actions immédiates
            5. Estime le temps de réaction nécessaire
            
            Réponse au format JSON avec:
            - danger_level (1-10)
            - objects_detected (liste)
            - location_estimate
            - immediate_actions
            - response_time_estimate
            - additional_comments
            """
            
            # Generate analysis
            response = self.vision_model.generate_content([prompt] + images)
            
            # Parse response
            analysis = self._parse_gemini_response(response.text)
            
            # Add to history
            self.chat_history.append({
                'timestamp': datetime.utcnow().isoformat(),
                'type': 'incident_analysis',
                'analysis': analysis
            })
            
            # Limit history
            if len(self.chat_history) > self.max_history:
                self.chat_history = self.chat_history[-self.max_history:]
            
            return analysis
            
        except Exception as e:
            self.logger.error(f"Gemini analysis error: {e}")
            return {"error": str(e), "analysis": "Failed to analyze incident"}
    
    def _create_detection_summary(self, detections: List[Dict]) -> str:
        """Create text summary from detections"""
        if not detections:
            return "Aucune détection"
        
        summary = {}
        for det in detections:
            class_name = det.get('class_name', 'Unknown')
            if class_name not in summary:
                summary[class_name] = 0
            summary[class_name] += 1
        
        lines = []
        for obj, count in summary.items():
            lines.append(f"- {obj}: {count}")
        
        return "\n".join(lines)
    
    def _parse_gemini_response(self, response: str) -> Dict:
        """Parse Gemini response, try to extract JSON"""
        try:
            # Try to find JSON in response
            start = response.find('{')
            end = response.rfind('}') + 1
            if start != -1 and end != 0:
                json_str = response[start:end]
                return json.loads(json_str)
        except:
            pass
        
        # Return as text if JSON parsing fails
        return {"raw_analysis": response}
    
    def chat_query(self, query: str, context: Dict = None) -> str:
        """Chat interface for queries"""
        if not self.enable_chatbot:
            return "Chatbot is disabled"
        
        try:
            # Build context
            context_str = ""
            if context:
                context_str = f"\nContexte: {json.dumps(context, indent=2)}"
            
            # Prepare prompt
            prompt = f"""
            {self.system_prompt}
            
            Historique récent (max 5 messages):
            {self._format_chat_history()}
            
            {context_str}
            
            Question de l'utilisateur: {query}
            
            Réponds de manière claire et professionnelle, orientée sécurité aéroportuaire.
            """
            
            # Get response
            response = self.text_model.generate_content(prompt)
            
            # Add to history
            self.chat_history.append({
                'timestamp': datetime.utcnow().isoformat(),
                'user': query,
                'assistant': response.text
            })
            
            # Limit history
            if len(self.chat_history) > self.max_history:
                self.chat_history = self.chat_history[-self.max_history:]
            
            return response.text
            
        except Exception as e:
            self.logger.error(f"Chat query error: {e}")
            return f"Erreur: {str(e)}"
    
    def search_objects(self, object_name: str, time_range: str = "last_24_hours") -> List[Dict]:
        """Search for specific objects in detection history"""
        if not self.enable_object_search:
            return []
        
        # This would integrate with your database
        # For now, return mock data
        return [
            {
                'object': object_name,
                'timestamp': datetime.utcnow().isoformat(),
                'camera': 'runway-cam-1',
                'confidence': 0.85,
                'image_path': 'storage/snapshots/example.jpg'
            }
        ]
    
    def generate_report(self, start_time: str, end_time: str) -> Dict:
        """Generate comprehensive report for time period"""
        # This would integrate with your incident database
        report = {
            'period': f"{start_time} to {end_time}",
            'total_incidents': 0,
            'incidents_by_type': {},
            'most_active_camera': None,
            'peak_hours': [],
            'recommendations': []
        }
        
        return report
    
    def _format_chat_history(self) -> str:
        """Format recent chat history"""
        if not self.chat_history:
            return "Aucun historique récent"
        
        recent = self.chat_history[-5:]  # Last 5 messages
        formatted = []
        for msg in recent:
            if 'user' in msg and 'assistant' in msg:
                formatted.append(f"User: {msg['user']}")
                formatted.append(f"Assistant: {msg['assistant'][:100]}...")
        
        return "\n".join(formatted)