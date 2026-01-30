#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Application Flask pour la génération de Documents d'Architecture Technique (DAT)
Optimisé pour Linux + Nginx
"""

from flask import Flask, request, send_file, jsonify
from flask_cors import CORS
import os
import logging
from datetime import datetime

from services.doc_service import DocumentService
from services.user_service import UserService
from services.cache_service import CacheService

# Configuration logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

app = Flask(__name__)

# ========== CONFIGURATION CORS CORRIGÉE ==========
CORS(app, 
     resources={
         r"/api/*": {
             "origins": [
                 "http://localhost:5173",
                 "http://127.0.0.1:5173",
                 "http://10.249.163.186:5173"
             ],
             "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
             "allow_headers": ["Content-Type", "Authorization"],
             "expose_headers": ["Content-Disposition"],
             "supports_credentials": False,
             "max_age": 3600  # Cache preflight pendant 1h
         }
     },
     send_wildcard=False,
     always_send=True
)

# Configuration Flask
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024
app.config['JSON_AS_ASCII'] = False

# Services
doc_service = DocumentService()
user_service = UserService()
cache_service = CacheService()

# ============================================================
# ROUTES API
# ============================================================

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check pour monitoring Nginx/système"""
    try:
        health_status = {
            "status": "healthy",
            "timestamp": datetime.now().isoformat(),
            "checks": {
                "template": doc_service.check_template(),
                "output_dir": doc_service.check_output_dir(),
                "libreoffice": doc_service.check_libreoffice(),
                "disk_space": doc_service.check_disk_space()
            }
        }
        
        all_healthy = all(health_status["checks"].values())
        status_code = 200 if all_healthy else 503
        
        return jsonify(health_status), status_code
    except Exception as e:
        logger.error(f"Health check failed: {e}")
        return jsonify({"status": "unhealthy", "error": str(e)}), 503


@app.route('/api/user-info', methods=['GET'])
def get_user_info():
    """Récupère les informations utilisateur"""
    try:
        # Récupérer depuis les headers (Nginx peut injecter les infos SSO)
        user_info = user_service.get_user_from_headers(request.headers)
        return jsonify(user_info)
    except Exception as e:
        logger.error(f"User info error: {e}")
        return jsonify({"error": str(e)}), 500


@app.route('/api/validate', methods=['POST'])
def validate_data():
    """Valide les données du formulaire avant génération"""
    try:
        if not request.json:
            return jsonify({"error": "Aucune donnée reçue"}), 400
        
        validation_result = doc_service.validate_data(request.json)
        
        if validation_result["valid"]:
            return jsonify({"valid": True, "message": "Données valides"})
        else:
            return jsonify({
                "valid": False,
                "errors": validation_result["errors"]
            }), 400
            
    except Exception as e:
        logger.error(f"Validation error: {e}")
        return jsonify({"error": str(e)}), 500


@app.route('/api/generate-docx', methods=['POST'])
def generate_docx():
    """Génère et télécharge le DAT en DOCX"""
    try:
        if not request.json:
            return jsonify({"error": "Aucune donnée reçue"}), 400
        
        data = request.json
        user_info = user_service.get_user_from_headers(request.headers)
        
        # Vérifier le cache
        cache_key = cache_service.generate_cache_key(data)
        cached_file = cache_service.get_cached_file(cache_key, 'docx')
        
        if cached_file and os.path.exists(cached_file):
            logger.info(f"Serving cached DOCX: {cache_key}")
            return send_file(
                cached_file,
                as_attachment=True,
                download_name=f"DAT_{data.get('titre_projet', 'export')}.docx",
                mimetype='application/vnd.openxmlformats-officedocument.wordprocessingml.document'
            )
        
        # Générer le document
        docx_path, base_name = doc_service.generate_docx(data, user_info)
        
        # Mettre en cache
        cache_service.cache_file(cache_key, docx_path, 'docx')
        
        return send_file(
            docx_path,
            as_attachment=True,
            download_name=f"{base_name}.docx",
            mimetype='application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        )
        
    except Exception as e:
        logger.error(f"DOCX generation error: {e}", exc_info=True)
        return jsonify({"error": f"Erreur génération DOCX: {str(e)}"}), 500


@app.route('/api/generate-odt', methods=['POST'])
def generate_odt():
    """Génère et télécharge le DAT en ODT"""
    try:
        if not request.json:
            return jsonify({"error": "Aucune donnée reçue"}), 400
        
        data = request.json
        user_info = user_service.get_user_from_headers(request.headers)
        
        # Vérifier le cache
        cache_key = cache_service.generate_cache_key(data)
        cached_file = cache_service.get_cached_file(cache_key, 'odt')
        
        if cached_file and os.path.exists(cached_file):
            logger.info(f"Serving cached ODT: {cache_key}")
            return send_file(
                cached_file,
                as_attachment=True,
                download_name=f"DAT_{data.get('titre_projet', 'export')}.odt",
                mimetype='application/vnd.oasis.opendocument.text'
            )
        
        # Générer d'abord le DOCX
        docx_path, base_name = doc_service.generate_docx(data, user_info)
        
        # Convertir en ODT
        odt_path = doc_service.convert_to_odt(docx_path, base_name)
        
        # Mettre en cache
        cache_service.cache_file(cache_key, odt_path, 'odt')
        
        return send_file(
            odt_path,
            as_attachment=True,
            download_name=f"{base_name}.odt",
            mimetype='application/vnd.oasis.opendocument.text'
        )
        
    except Exception as e:
        logger.error(f"ODT generation error: {e}", exc_info=True)
        return jsonify({"error": f"Erreur génération ODT: {str(e)}"}), 500


@app.route('/api/generate-pdf', methods=['POST'])
def generate_pdf():
    """Génère et télécharge le DAT en PDF"""
    try:
        if not request.json:
            return jsonify({"error": "Aucune donnée reçue"}), 400
        
        data = request.json
        user_info = user_service.get_user_from_headers(request.headers)
        
        # Vérifier le cache
        cache_key = cache_service.generate_cache_key(data)
        cached_file = cache_service.get_cached_file(cache_key, 'pdf')
        
        if cached_file and os.path.exists(cached_file):
            logger.info(f"Serving cached PDF: {cache_key}")
            return send_file(
                cached_file,
                as_attachment=True,
                download_name=f"DAT_{data.get('titre_projet', 'export')}.pdf",
                mimetype='application/pdf'
            )
        
        # Générer d'abord le DOCX
        docx_path, base_name = doc_service.generate_docx(data, user_info)
        
        # Convertir en PDF
        pdf_path = doc_service.convert_to_pdf(docx_path, base_name)
        
        # Mettre en cache
        cache_service.cache_file(cache_key, pdf_path, 'pdf')
        
        return send_file(
            pdf_path,
            as_attachment=True,
            download_name=f"{base_name}.pdf",
            mimetype='application/pdf'
        )
        
    except Exception as e:
        logger.error(f"PDF generation error: {e}", exc_info=True)
        return jsonify({"error": f"Erreur génération PDF: {str(e)}"}), 500


@app.route('/api/cleanup', methods=['POST'])
def cleanup_old_files():
    """Nettoie les fichiers anciens (tâche de maintenance)"""
    try:
        # Vérifier le token d'administration (à sécuriser)
        auth_header = request.headers.get('Authorization', '')
        if not auth_header.startswith('Bearer '):
            return jsonify({"error": "Non autorisé"}), 401
        
        deleted_count = cache_service.cleanup_old_files(max_age_hours=24)
        
        return jsonify({
            "message": "Nettoyage effectué",
            "files_deleted": deleted_count
        })
        
    except Exception as e:
        logger.error(f"Cleanup error: {e}")
        return jsonify({"error": str(e)}), 500


# ============================================================
# GESTION DES ERREURS
# ============================================================

@app.errorhandler(404)
def not_found(error):
    return jsonify({"error": "Route non trouvée"}), 404

@app.errorhandler(500)
def internal_error(error):
    logger.error(f"Internal error: {error}")
    return jsonify({"error": "Erreur interne du serveur"}), 500

@app.errorhandler(413)
def request_entity_too_large(error):
    return jsonify({"error": "Fichier trop volumineux (max 16MB)"}), 413


@app.route('/api/preview-pdf', methods=['POST'])
def preview_pdf():
    """Génère un PDF pour prévisualisation en temps réel"""
    try:
        logger.info("=== DÉBUT PREVIEW PDF ===")
        
        if not request.json:
            logger.error("Aucune donnée reçue")
            return jsonify({"error": "Aucune donnée reçue"}), 400
        
        data = request.json
        user_info = user_service.get_user_from_headers(request.headers)
        
        # Validation minimale
        if not data.get('titre_projet'):
            logger.error("Titre projet manquant")
            return jsonify({"error": "Le titre du projet est requis"}), 400
        
        logger.info(f"Projet: {data.get('titre_projet')}")
        
        # Générer le DOCX avec le contexte correct
        logger.info("Génération DOCX...")
        docx_path, base_name = doc_service.generate_docx(data, user_info)
        logger.info(f"DOCX généré: {docx_path}")
        
        # Convertir en PDF
        logger.info("Conversion PDF...")
        pdf_path = doc_service.convert_to_pdf(docx_path, base_name)
        logger.info(f"PDF généré: {pdf_path}")
        
        # Vérifier que le PDF existe
        if not os.path.exists(pdf_path):
            raise Exception(f"PDF non créé: {pdf_path}")
        
        file_size = os.path.getsize(pdf_path)
        logger.info(f"Taille PDF: {file_size} bytes")
        
        # Retourner le PDF pour affichage inline
        return send_file(
            pdf_path,
            mimetype='application/pdf',
            as_attachment=False,  # Important : affichage inline
            download_name=None
        )
        
    except Exception as e:
        logger.error(f"Erreur prévisualisation PDF: {e}", exc_info=True)
        return jsonify({"error": f"Erreur génération: {str(e)}"}), 500



# ============================================================
# DÉMARRAGE
# ============================================================

if __name__ == '__main__':
    # Mode développement uniquement
    # En production, utiliser Gunicorn/uWSGI
    app.run(host='0.0.0.0', port=5000, debug=True)
