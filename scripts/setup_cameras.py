#!/usr/bin/env python3
"""
Script de configuration des caméras SIPIP
"""

import json
import os
import sys
from pathlib import Path

def _get_cameras_config():
    config_path = Path("config/cameras.json")
    
    # Create config directory if it doesn't exist
    config_path.parent.mkdir(parents=True, exist_ok=True)

    if not config_path.exists() or config_path.stat().st_size == 0:
        # If file doesn't exist or is empty, create with default structure
        initial_config = {"cameras": []}
        with open(config_path, 'w') as f:
            json.dump(initial_config, f, indent=2)
        return initial_config
    
    try:
        with open(config_path, 'r') as f:
            config = json.load(f)
        if "cameras" not in config:
            config["cameras"] = []
        return config
    except json.JSONDecodeError:
        print(" Erreur: Fichier config/cameras.json est corrompu ou mal formé. Le réinitialiser.")
        initial_config = {"cameras": []}
        with open(config_path, 'w') as f:
            json.dump(initial_config, f, indent=2)
        return initial_config
    except Exception as e:
        print(f" Erreur lors de la lecture de config/cameras.json: {e}")
        return {"cameras": []}

def _save_cameras_config(config):
    config_path = Path("config/cameras.json")
    try:
        with open(config_path, 'w') as f:
            json.dump(config, f, indent=2)
        return True
    except Exception as e:
        print(f" Erreur lors de l'écriture dans config/cameras.json: {e}")
        return False

def setup_cameras_config():
    """Afficher la configuration actuelle des caméras"""
    print(" Configuration des caméras SIPIP")
    print("="*50)
    
    config = _get_cameras_config()
    cameras = config.get('cameras', [])

    if not cameras:
        print("\n Aucune caméra configurée.")
        print("   Utilisez l'option 2 pour ajouter une nouvelle caméra.")
        return True

    print(f"\n {len(cameras)} caméra(s) configurée(s):")
    for i, camera in enumerate(cameras):
        print(f"\n Caméra #{i+1}: {camera.get('name', 'Sans nom')}")
        print(f"   ID: {camera.get('id', 'N/A')}")
        print(f"   Type: {camera.get('type', 'N/A')}")
        print(f"   URL: {camera.get('url', 'Non configurée')}")
        print(f"   Emplacement: {camera.get('location', 'N/A')}")
        print(f"   Statut: {' Activée' if camera.get('enabled', False) else ' Désactivée'}")
    
    print("\n Pour modifier la configuration:")
    print("   1. Éditez le fichier config/cameras.json directement (pour des modifications avancées).")
    print("   2. Redémarrez le système pour appliquer les changements: python run_sipip.py")
    return True

def add_camera_interactive():
    """Ajouter une caméra interactivement"""
    print("\n Ajout d'une nouvelle caméra")
    print("-"*30)
    
    camera_id = input("ID de la caméra (ex: runway-cam-3): ").strip()
    if not camera_id:
        print(" L'ID de la caméra ne peut pas être vide.")
        return
    
    config = _get_cameras_config()
    if any(c.get('id') == camera_id for c in config.get('cameras', [])):
        print(f" Une caméra avec l'ID '{camera_id}' existe déjà. Veuillez utiliser un ID unique.")
        return

    camera_name = input("Nom de la caméra: ").strip()
    camera_type = input("Type (rtsp/http): ").strip().lower()
    if camera_type not in ['rtsp', 'http']:
        print(" Type de caméra invalide. Utilisez 'rtsp' ou 'http'.")
        return

    camera_url = input("URL RTSP/HTTP: ").strip()
    if not camera_url:
        print(" L'URL de la caméra ne peut pas être vide.")
        return

    camera_location = input("Emplacement: ").strip()
    
    new_camera = {
        "id": camera_id,
        "name": camera_name,
        "type": camera_type,
        "url": camera_url,
        "location": camera_location,
        "enabled": True,
        "priority": 99
    }
    
    config['cameras'].append(new_camera)
    if _save_cameras_config(config):
        print(f"\n Caméra '{camera_name}' ajoutée avec succès!")
        print("   Redémarrez le système pour appliquer les changements.")
    else:
        print(" Échec de l'ajout de la caméra.")

def test_camera_connection():
    """Tester la connexion à une caméra"""
    print("\n Test de connexion caméra")
    print("-"*30)
    
    config = _get_cameras_config()
    cameras = config.get('cameras', [])

def main():
    """Menu principal"""
    print("""
    
            Configuration des Caméras        
                    SIPIP PRO                
    
    """)
    
    while True:
        print("\nOptions:")
        print("  1. Afficher la configuration actuelle")
        print("  2. Ajouter une nouvelle caméra")
        print("  3. Tester la connexion d'une caméra")
        print("  4. Quitter")
        
        choice = input("\nVotre choix (1-4): ").strip()
        
        if choice == "1":
            setup_cameras_config()
        elif choice == "2":
            add_camera_interactive()
        elif choice == "3":
            test_camera_connection()
        elif choice == "4":
            print("\nAu revoir! ")
            break
        else:
            print(" Choix invalide")

if __name__ == "__main__":
    # Vérifier que nous sommes dans le bon répertoire
    if not Path("config").exists():
        print(" Veuillez exécuter ce script depuis le répertoire SIPIP_PRO")
        sys.exit(1)
    
    main()
