#!/usr/bin/env python3
"""
SIPIP - Script de lancement principal
Usage: python run_sipip.py [options]
"""

import os
import sys
import argparse
import subprocess
import time
import signal
import webbrowser
import shutil
from pathlib import Path

def print_banner():
    banner = """
    
                       SIPIP PRO SYSTEM v2.0                  
          Système Intelligent de Prévention des Incursions   
                      sur Piste Aéroportuaire                 
    
    
     Répertoire: {}
     Dashboard: http://localhost:3000
     API Backend: http://localhost:4002
     Détection: http://localhost:5000
    
    Options:
      --start-all       Démarrer tous les services
      --backend-only    Démarrer uniquement le backend
      --frontend-only   Démarrer uniquement le frontend
      --detection-only  Démarrer uniquement la détection
      --install         Installer les dépendances
      --update          Mettre à jour le système
      --help            Afficher cette aide
    """.format(Path.cwd())
    print(banner)

def check_requirements():
    """Vérifier les prérequis système"""
    print(" Vérification des prérequis...")
    
    # Use 'where' on Windows and 'which' on others for better cross-platform compatibility
    node_found = shutil.which("node") is not None
    npm_found = shutil.which("npm") is not None

    requirements = [
        ("Python 3.8+", sys.version_info >= (3, 8)),
        ("Node.js", node_found),
        ("npm", npm_found),
    ]
    
    all_ok = True
    for req_name, req_met in requirements:
        status = "✔️" if req_met else "❌"
        print(f"  {status} {req_name}")
        if not req_met:
            all_ok = False
    
    return all_ok

def _get_npm_command():
    """Returns the appropriate npm command for the OS."""
    if sys.platform == "win32":
        return ["cmd.exe", "/c", "npm"]
    return ["npm"]

def install_dependencies():
    """Installer les dépendances Python et Node.js"""
    print(" Installation des dépendances...")
    
    try:
        npm_cmd = _get_npm_command()
        # Install Python dependencies
        print("  Installing Python packages...")
        subprocess.run([sys.executable, "-m", "pip", "install", "-r", "requirements.txt"], 
                      check=True)
        
        # Install backend dependencies
        print("  Installing Backend packages...")
        subprocess.run(npm_cmd + ["install"], cwd="backend", check=True)
        
        # Install frontend dependencies
        print("  Installing Frontend packages...")
        subprocess.run(npm_cmd + ["install"], cwd="frontend/", check=True)
        
        print(" Dépendances installées avec succès")
        return True
        
    except subprocess.CalledProcessError as e:
        print(f" Erreur d'installation: {e}")
        return False

def start_backend():
    """Démarrer le backend Node.js"""
    print(" Démarrage du backend...")
    try:
        npm_cmd = _get_npm_command()
        backend_proc = subprocess.Popen(
            npm_cmd + ["start"],
            cwd="backend",
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True
        )
        time.sleep(3)
        print(" Backend démarré sur http://localhost:4002")
        return backend_proc
    except Exception as e:
        print(f" Erreur backend: {e}")
        return None

def start_frontend():
    """Démarrer le frontend React"""
    print(" Démarrage du frontend...")
    try:
        npm_cmd = _get_npm_command()
        frontend_proc = subprocess.Popen(
            npm_cmd + ["run", "dev"], # Changed from "start" to "run dev"
            cwd="frontend/",
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True
        )
        time.sleep(5)
        print(" Frontend démarré sur http://localhost:3000")
        return frontend_proc
    except Exception as e:
        print(f" Erreur frontend: {e}")
        return None

def start_detection():
    """Démarrer le système de détection Python"""
    print(" Démarrage du système de détection...")
    try:
        detection_proc = subprocess.Popen(
            [sys.executable, "detection/sipip_main.py"],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True
        )
        time.sleep(2)
        print(" Système de détection démarré")
        return detection_proc
    except Exception as e:
        print(f" Erreur détection: {e}")
        return None

def main():
    parser = argparse.ArgumentParser(description="SIPIP System Launcher")
    parser.add_argument("--start-all", action="store_true", help="Start all services")
    parser.add_argument("--backend-only", action="store_true", help="Start backend only")
    parser.add_argument("--frontend-only", action="store_true", help="Start frontend only")
    parser.add_argument("--detection-only", action="store_true", help="Start detection only")
    parser.add_argument("--install", action="store_true", help="Install dependencies")
    parser.add_argument("--update", action="store_true", help="Update system")
    parser.add_argument("--open-dashboard", action="store_true", help="Open dashboard in browser")
    
    args = parser.parse_args()
    
    print_banner()
    
    if args.install:
        install_dependencies()
        return
    
    if args.update:
        print(" Mise à jour du système...")
        # Implementation for update
        return
    
    if not check_requirements():
        print(" Prérequis système non satisfaits")
        sys.exit(1)
    
    processes = []
    
    try:
        if args.start_all or (not any([args.backend_only, args.frontend_only, args.detection_only])):
            # Start all services
            backend = start_backend()
            if backend:
                processes.append(("Backend", backend))
                time.sleep(2)
            
            frontend = start_frontend()
            if frontend:
                processes.append(("Frontend", frontend))
                time.sleep(3)
            
            detection = start_detection()
            if detection:
                processes.append(("Détection", detection))
            
            if args.open_dashboard:
                time.sleep(5)
                webbrowser.open("http://localhost:3000")
            
        elif args.backend_only:
            backend = start_backend()
            if backend:
                processes.append(("Backend", backend))
        
        elif args.frontend_only:
            frontend = start_frontend()
            if frontend:
                processes.append(("Frontend", frontend))
        
        elif args.detection_only:
            detection = start_detection()
            if detection:
                processes.append(("Détection", detection))
        
        # Keep running until interrupted
        print("\n" + "="*60)
        print(" Système SIPIP démarré avec succès!")
        print("\nAppuyez sur Ctrl+C pour arrêter tous les services")
        print("="*60)
        
        try:
            while True:
                time.sleep(1)
        except KeyboardInterrupt:
            print("\n Arrêt demandé...")
        
    finally:
        # Cleanup
        print("\n Nettoyage des processus...")
        for name, proc in processes:
            if proc and proc.poll() is None:
                print(f"  Arrêt de {name}...")
                proc.terminate()
                try:
                    proc.wait(timeout=5)
                    print(f"   {name} arrêté")
                except subprocess.TimeoutExpired:
                    proc.kill()
                    print(f"    {name} forcé à s'arrêter")
        
        print("\n SIPIP arrêté proprement. Au revoir!")

if __name__ == "__main__":
    # Add shutil for check_requirements
    import shutil
    main()
