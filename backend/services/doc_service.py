#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Service de génération et conversion de documents
Optimisé pour Linux avec LibreOffice headless
"""

import os
import sys
import subprocess
import datetime
import logging
import shutil
from pathlib import Path

from docx import Document
from docxtpl import DocxTemplate
from htmldocx import HtmlToDocx
from docxcompose.composer import Composer
import bleach

logger = logging.getLogger(__name__)

# Configuration avec chemins absolus (plus robuste)
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEMPLATE_PATH = os.path.join(BASE_DIR, "template", "dat_template.docx")
OUTPUT_DIR = os.path.join(BASE_DIR, "output")
CACHE_DIR = os.path.join(BASE_DIR, "cache")

ALLOWED_HTML_TAGS = ['p', 'br', 'strong', 'em', 'ul', 'ol', 'li', 'b', 'i', 'u', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr', 'table', 'tr', 'td', 'th', 'thead', 'tbody']
ALLOWED_HTML_ATTRIBUTES = {'*': ['class', 'id']}


class DocumentService:
    """Service de gestion des documents DAT"""
    
    def __init__(self):
        self.template_path = TEMPLATE_PATH
        self.output_dir = OUTPUT_DIR
        self.cache_dir = CACHE_DIR
        self._ensure_directories()
    
    def _ensure_directories(self):
        """Crée les répertoires nécessaires"""
        for directory in [self.output_dir, self.cache_dir]:
            if not os.path.exists(directory):
                os.makedirs(directory)
                logger.info(f"Directory created: {directory}")
    
    # ============================================================
    # HEALTH CHECKS
    # ============================================================
    
    def check_template(self):
        """Vérifie l'existence du template"""
        return os.path.exists(self.template_path)
    
    def check_output_dir(self):
        """Vérifie que le répertoire de sortie est accessible"""
        return os.path.exists(self.output_dir) and os.access(self.output_dir, os.W_OK)
    
    def check_libreoffice(self):
        """Vérifie que LibreOffice est disponible"""
        try:
            result = subprocess.run(
                ['libreoffice', '--version'],
                capture_output=True,
                timeout=5,
                text=True
            )
            logger.info(f"LibreOffice version: {result.stdout.strip()}")
            return result.returncode == 0
        except Exception as e:
            logger.warning(f"LibreOffice check failed: {e}")
            return False
    
    def check_disk_space(self):
        """Vérifie l'espace disque disponible (min 100MB)"""
        try:
            stat = shutil.disk_usage(self.output_dir)
            free_mb = stat.free / (1024 * 1024)
            return free_mb > 100
        except Exception as e:
            logger.warning(f"Disk space check failed: {e}")
            return False
    
    # ============================================================
    # VALIDATION
    # ============================================================
    
    def validate_data(self, data):
        """Valide les données du formulaire"""
        errors = []
        
        # Champs obligatoires
        if not data.get('titre_projet'):
            errors.append("Le titre du projet est obligatoire")
        
        # Validation longueur
        if len(data.get('titre_projet', '')) > 200:
            errors.append("Le titre du projet est trop long (max 200 caractères)")
        
        return {
            "valid": len(errors) == 0,
            "errors": errors
        }
    
    # ============================================================
    # UTILITAIRES HTML
    # ============================================================
    
    def sanitize_html(self, html_content):
        """Nettoie le HTML"""
        if not html_content:
            return ""
        return bleach.clean(
            html_content,
            tags=ALLOWED_HTML_TAGS,
            attributes=ALLOWED_HTML_ATTRIBUTES,
            strip=True
        )
    
    def html_to_subdoc(self, doc_template, html_content):
        """Convertit le HTML en sous-document Word"""
        subdoc = doc_template.new_subdoc()
        html_clean = self.sanitize_html(html_content)
        
        if html_clean:
            try:
                tmp_doc = Document()
                parser = HtmlToDocx()
                parser.add_html_to_document(html_clean, tmp_doc)
                
                composer = Composer(subdoc)
                composer.append(tmp_doc)
            except Exception as e:
                logger.warning(f"HTML conversion error: {e}")
                # Fallback: texte brut
                subdoc.add_paragraph(html_clean)
        
        return subdoc
    
    # ============================================================
    # FORMATAGE DES DONNÉES
    # ============================================================
    
    def format_technos_for_template(self, technos_list):
        """Formate les technologies pour le template DOCX"""
        formatted = []
        
        # Mapping des catégories vers libellés métier
        category_labels = {
            "os": "Système d'exploitation",
            "langages": "Langage de programmation",
            "frameworks_frontend": "Framework Frontend",
            "frameworks_backend": "Framework Backend",
            "bases_donnees": "Base de données",
            "serveurs_web": "Serveur Web / Proxy",
            "sso_auth": "SSO / Authentification",
            "outils_conteneurisation": "Conteneurisation",
            "outils_monitoring": "Monitoring"
        }
        
        for tech in technos_list:
            formatted.append({
                "tiers": category_labels.get(tech.get('category'), 'Autre'),
                "produit": tech.get('nom', ''),
                "version": tech.get('version', ''),
                "statut": "⚠️ Assujetti" if tech.get('statut') == 'assujetti' else ""
            })
        
        return formatted
    
    def format_date_fr(self, date_str):
        """Formate une date en français"""
        if not date_str:
            return ""
        try:
            date_obj = datetime.datetime.strptime(date_str, "%Y-%m-%d")
            return date_obj.strftime("%d/%m/%Y")
        except:
            return date_str
    
    # ============================================================
    # NETTOYAGE DES LIGNES VIDES
    # ============================================================
    
    def remove_empty_rows(self, doc_path):
        """Supprime les lignes vides des tableaux"""
        try:
            document = Document(doc_path)
            
            for table in document.tables:
                # Parcourir en sens inverse
                for i in range(len(table.rows) - 1, -1, -1):
                    row = table.rows[i]
                    # Vérifier si toutes les cellules sont vides
                    is_empty = all(cell.text.strip() == "" for cell in row.cells)
                    
                    if is_empty:
                        # Supprimer la ligne
                        tbl = table._tbl
                        tr = row._tr
                        tbl.remove(tr)
            
            document.save(doc_path)
            logger.info(f"Empty rows removed from {doc_path}")
            
        except Exception as e:
            logger.warning(f"Failed to remove empty rows: {e}")
    
    # ============================================================
    # GÉNÉRATION DOCX
    # ============================================================
    
    def generate_docx(self, data, user_info):
        """Génère le document DOCX"""
        logger.info(f"Generating DOCX for project: {data.get('titre_projet')}")
        
        if not self.check_template():
            raise FileNotFoundError(f"Template not found: {self.template_path}")
        
        date_jour = datetime.datetime.now().strftime('%d/%m/%Y')
        
        doc = DocxTemplate(self.template_path)
        
        # Conversion des champs HTML en sous-documents
        html_fields = {
            'description_fonctionnelle': data.get('description_fonctionnelle', ''),
            'description_architecture': data.get('description_architecture', ''),
            'description_authentification': data.get('description_authentification', ''),
            'description_administrationtechnique': data.get('description_administrationtechnique', ''),
            'description_adminfonctionnelle': data.get('description_adminfonctionnelle', ''),
            'description_interapplicative': data.get('description_interapplicative', ''),
            'deploiement': data.get('deploiement', ''),
            'migration_reprise': data.get('migration_reprise', ''),
            'supervision': data.get('supervision', ''),
            'sauvegarde_restauration': data.get('sauvegarde_restauration', '')
        }
        
        subdocs = {}
        for key, html_content in html_fields.items():
            subdocs[key] = self.html_to_subdoc(doc, html_content)
        
        # Préparer le contexte
        contexte = {
            # Identification
            "date": date_jour,
            "version": data.get('version', '1.0'),
            "titre_projet": data.get('titre_projet', 'PROJET_SANS_NOM'),
            "chef_projet": data.get('chef_projet', user_info.get('nom_complet', '')),
            "contact_tech": data.get('contact_tech', user_info.get('nom_complet', '')),
            "description_doc": data.get('description_doc', 'Création initiale'),
            
            # Description
            "description_fonctionnelle": subdocs['description_fonctionnelle'],
            "documents_reference": data.get('documents_reference', []),
            "glossaire": data.get('glossaire', []),
            
            # Acteurs
            "acteurs": data.get('acteurs', []),
            
            # Architecture
            "briques_fonctionnelles": data.get('briques_fonctionnelles', []),
            
            # Échanges
            "echanges_donnees": [
                {
                    **echange,
                    "brique_fonctionnelle": echange.get('brique_fonctionnelle', 'N/A'),
                    "frequenceechange": echange.get('frequence', '')
                }
                for echange in data.get('echanges_donnees', [])
            ],
            
            # Architecture détaillée
            "description_architecture": subdocs['description_architecture'],
            "description_authentification": subdocs['description_authentification'],
            "description_administrationtechnique": subdocs['description_administrationtechnique'],
            "description_adminfonctionnelle": subdocs['description_adminfonctionnelle'],
            "description_interapplicative": subdocs['description_interapplicative'],
            
            # Technologies - UTILISE self.format_technos_for_template
            "choix_technologiques": self.format_technos_for_template(data.get('choix_technologiques', [])),
            "segmentation_dr": data.get('segmentation_dr', 'Non'),
            
            # DNS
            "dns_nom": data.get('dns_nom', []),
            
            # Cycle de vie
            "deploiement": subdocs['deploiement'],
            "migration_reprise": subdocs['migration_reprise'],
            "supervision": subdocs['supervision'],
            "sauvegarde_restauration": subdocs['sauvegarde_restauration'],
            
            # Dépendances
            "dependances_externes": data.get('dependances_externes', []),
            "dependance_app_externes": data.get('dependance_app_externes', []),
            
            # Planification - UTILISE self.format_date_fr
            "date_installation": self.format_date_fr(data.get('date_installation', '')),
            "date_ouverture": self.format_date_fr(data.get('date_ouverture', '')),
            "contraintes": data.get('contraintes', ''),
            
            # Infrastructure
            "vms": data.get('vms', []),
            
            # Niveau de service
            "niveau_services": data.get('niveau_services', ''),
            
            # Schémas (pour évolutions futures)
            "has_schema": False,
            "schema_description": "",
            "schemas": []
        }
        
        # Rendre le document
        try:
            doc.render(contexte)
        except Exception as e:
            logger.error(f"Template rendering error: {e}")
            raise Exception(f"Erreur lors du rendu du template: {e}")
        
        # Sauvegarder
        nom_clean = f"DAT_{data.get('titre_projet', 'export')}".replace(" ", "_").replace("/", "-")
        nom_clean = "".join(c for c in nom_clean if c.isalnum() or c in ('_', '-'))
        
        chemin_docx = os.path.abspath(os.path.join(self.output_dir, f"{nom_clean}.docx"))
        doc.save(chemin_docx)
        
        # Nettoyer les lignes vides - UTILISE self.remove_empty_rows
        self.remove_empty_rows(chemin_docx)
        
        logger.info(f"DOCX generated: {chemin_docx}")
        
        return chemin_docx, nom_clean
    
    # ============================================================
    # CONVERSIONS
    # ============================================================
    
    def convert_to_odt(self, docx_path, base_name):
        """Convertit DOCX en ODT avec LibreOffice"""
        logger.info(f"Converting to ODT: {docx_path}")
        
        output_dir = os.path.dirname(docx_path)
        odt_path = os.path.join(output_dir, f"{base_name}.odt")
        
        # Supprimer si existe déjà
        if os.path.exists(odt_path):
            os.remove(odt_path)
        
        # Conversion avec LibreOffice headless
        cmd = [
            'libreoffice',
            '--headless',
            '--nologo',
            '--nofirststartwizard',
            '--convert-to', 'odt',
            '--outdir', output_dir,
            docx_path
        ]
        
        try:
            result = subprocess.run(
                cmd,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                timeout=60,
                text=True
            )
            
            if result.returncode != 0:
                raise Exception(f"LibreOffice conversion failed: {result.stderr}")
            
            if not os.path.exists(odt_path):
                raise Exception(f"ODT file not created: {odt_path}")
            
            logger.info(f"ODT generated: {odt_path}")
            return odt_path
            
        except subprocess.TimeoutExpired:
            raise Exception("Conversion ODT timeout (>60s)")
        except Exception as e:
            logger.error(f"ODT conversion error: {e}")
            raise
    
    def convert_to_pdf(self, docx_path, base_name):
        """Convertit DOCX en PDF avec LibreOffice"""
        logger.info(f"Converting to PDF: {docx_path}")
        
        output_dir = os.path.dirname(docx_path)
        pdf_path = os.path.join(output_dir, f"{base_name}.pdf")
        
        # Supprimer si existe déjà
        if os.path.exists(pdf_path):
            os.remove(pdf_path)
        
        # Conversion avec LibreOffice headless
        cmd = [
            'libreoffice',
            '--headless',
            '--nologo',
            '--nofirststartwizard',
            '--convert-to', 'pdf',
            '--outdir', output_dir,
            docx_path
        ]
        
        try:
            result = subprocess.run(
                cmd,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                timeout=90,
                text=True
            )
            
            if result.returncode != 0:
                raise Exception(f"LibreOffice conversion failed: {result.stderr}")
            
            if not os.path.exists(pdf_path):
                raise Exception(f"PDF file not created: {pdf_path}")
            
            logger.info(f"PDF generated: {pdf_path}")
            return pdf_path
            
        except subprocess.TimeoutExpired:
            raise Exception("Conversion PDF timeout (>90s)")
        except Exception as e:
            logger.error(f"PDF conversion error: {e}")
            raise
    ALLOWED_IMAGE_FORMATS = {'PNG', 'JPEG', 'JPG', 'GIF', 'WEBP'}
    MAX_IMAGE_SIZE = 5 * 1024 * 1024  # 5MB
    DEFAULT_IMAGE_WIDTH_MM = 150  # Largeur optimale pour A4
    
    def validate_and_process_image(self, image_data_base64, max_width_mm=None):
        """
        Valide et traite une image Base64 pour insertion dans DOCX
        Retourne un objet InlineImage prêt pour docxtpl
        """
        if not image_data_base64:
            return None
            
        try:
            # Nettoyage du header Base64 (data:image/png;base64,...)
            if ',' in image_data_base64:
                header, encoded = image_data_base64.split(',', 1)
            else:
                encoded = image_data_base64
            
            # Décodage et validation de taille
            image_bytes = base64.b64decode(encoded)
            if len(image_bytes) > self.MAX_IMAGE_SIZE:
                raise Exception(f"Image trop volumineuse: {len(image_bytes)} bytes (max {self.MAX_IMAGE_SIZE})")
            
            # Validation avec PIL
            image_stream = io.BytesIO(image_bytes)
            img = Image.open(image_stream)
            
            if img.format not in self.ALLOWED_IMAGE_FORMATS:
                raise Exception(f"Format d'image non autorisé: {img.format}")
            
            # Redimensionnement si nécessaire
            max_width_px = 800  # Largeur maximale en pixels
            if img.width > max_width_px:
                ratio = max_width_px / img.width
                new_height = int(img.height * ratio)
                img = img.resize((max_width_px, new_height), Image.Resampling.LANCZOS)
                
                # Re-sérialiser l'image redimensionnée
                output_stream = io.BytesIO()
                img.save(output_stream, format=img.format, quality=85, optimize=True)
                image_bytes = output_stream.getvalue()
            
            # Création de l'objet InlineImage pour docxtpl
            final_stream = io.BytesIO(image_bytes)
            width_mm = max_width_mm or self.DEFAULT_IMAGE_WIDTH_MM
            
            logger.info(f"Image traitée: {img.format}, {img.width}x{img.height}px, {len(image_bytes)} bytes")
            
            return InlineImage(None, final_stream, width=Mm(width_mm))
            
        except Exception as e:
            logger.error(f"Erreur traitement image: {e}")
            raise Exception(f"Image invalide: {e}")
    
    def generate_docx(self, data, user_info):
        """Génère le document DOCX avec images intégrées"""
        logger.info(f"Generating DOCX for project: {data.get('titre_projet')}")
        
        if not self.check_template():
            raise FileNotFoundError(f"Template not found: {self.template_path}")
        
        date_jour = datetime.datetime.now().strftime('%d/%m/%Y')
        doc = DocxTemplate(self.template_path)
        
        # === TRAITEMENT DES SOUS-DOCUMENTS HTML (existant) ===
        html_fields = {
            'description_fonctionnelle': data.get('description_fonctionnelle', ''),
            'description_architecture': data.get('description_architecture', ''),
            'description_authentification': data.get('description_authentification', ''),
            'description_administrationtechnique': data.get('description_administrationtechnique', ''),
            'description_adminfonctionnelle': data.get('description_adminfonctionnelle', ''),
            'description_interapplicative': data.get('description_interapplicative', ''),
            'deploiement': data.get('deploiement', ''),
            'migration_reprise': data.get('migration_reprise', ''),
            'supervision': data.get('supervision', ''),
            'sauvegarde_restauration': data.get('sauvegarde_restauration', '')
        }
        
        subdocs = {}
        for key, html_content in html_fields.items():
            subdocs[key] = self.html_to_subdoc(doc, html_content)
        
        # === TRAITEMENT DES SCHÉMAS FONCTIONNELS ===
        schemas_processed = []
        raw_schemas = data.get('schemas', [])
        
        for schema in raw_schemas:
            try:
                image_obj = None
                if schema.get('image_data'):
                    image_obj = self.validate_and_process_image(schema['image_data'])
                
                schemas_processed.append({
                    "titre": schema.get('titre', ''),
                    "description": schema.get('description', ''),
                    "image": image_obj  # InlineImage ou None
                })
            except Exception as e:
                logger.warning(f"Schéma ignoré à cause d'une erreur d'image: {e}")
                # Conserver le schéma sans image
                schemas_processed.append({
                    "titre": schema.get('titre', ''),
                    "description": schema.get('description', ''),
                    "image": None
                })
        
        # === TRAITEMENT DU SCHÉMA D'ARCHITECTURE PRINCIPAL ===
        schema_architecture_image = None
        if data.get('schema_architecture_img'):
            try:
                schema_architecture_image = self.validate_and_process_image(
                    data['schema_architecture_img'], 
                    max_width_mm=160  # Plus large pour le schéma principal
                )
            except Exception as e:
                logger.warning(f"Schéma d'architecture ignoré: {e}")
        
        # === CONSTRUCTION DU CONTEXTE COMPLET ===
        contexte = {
            # Identification (existant)
            "date": date_jour,
            "version": data.get('version', '1.0'),
            "titre_projet": data.get('titre_projet', 'PROJET_SANS_NOM'),
            "chef_projet": data.get('chef_projet', user_info.get('nom_complet', '')),
            "contact_tech": data.get('contact_tech', user_info.get('nom_complet', '')),
            "description_doc": data.get('description_doc', 'Création initiale'),
            
            # Description (existant)
            "objet_document": data.get('objet_document', ''),
            "documents_reference": data.get('documents_reference', []),
            "glossaire": data.get('glossaire', []),
            
            # Acteurs (existant)
            "acteurs": data.get('acteurs', []),
            
            # Architecture (existant)
            "briques_fonctionnelles": data.get('briques_fonctionnelles', []),
            
            # === SCHÉMAS FONCTIONNELS (NOUVEAU) ===
            "has_schema": len(schemas_processed) > 0,
            "schema_description": data.get('schema_description', ''),
            "schemas": schemas_processed,
            
            # Échanges (existant avec ajout brique fonctionnelle)
            "echanges_donnees": [
                {
                    **echange,
                    "brique_fonctionnelle": echange.get('brique_fonctionnelle', 'N/A'),
                    "frequenceechange": echange.get('frequence', '')
                }
                for echange in data.get('echanges_donnees', [])
            ],
            
            # Architecture détaillée (existant + NOUVEAU schéma)
            "description_architecture": subdocs['description_architecture'],
            "schema_architecture_image": schema_architecture_image,  # NOUVELLE VARIABLE
            "description_authentification": subdocs['description_authentification'],
            "description_administrationtechnique": subdocs['description_administrationtechnique'],
            "description_adminfonctionnelle": subdocs['description_adminfonctionnelle'],
            "description_interapplicative": subdocs['description_interapplicative'],
            
            # Technologies (existant)
            "choix_technologiques": self.format_technos_for_template(data.get('choix_technologiques', [])),
            "segmentation_dr": data.get('segmentation_dr', 'Non'),
            
            # DNS (existant)
            "dns_nom": data.get('dns_nom', []),
            
            # Cycle de vie (existant)
            "deploiement": subdocs['deploiement'],
            "migration_reprise": subdocs['migration_reprise'],
            "supervision": subdocs['supervision'],
            "sauvegarde_restauration": subdocs['sauvegarde_restauration'],
            
            # Dépendances (existant)
            "dependances_externes": data.get('dependances_externes', []),
            "dependance_app_externes": data.get('dependance_app_externes', []),
            
            # Planification (existant)
            "date_installation": self.format_date_fr(data.get('date_installation', '')),
            "date_ouverture": self.format_date_fr(data.get('date_ouverture', '')),
            "contraintes": data.get('contraintes', ''),
            
            # Infrastructure (existant)
            "vms": data.get('vms', []),
            
            # Niveau de service (existant)
            "niveau_services": data.get('niveau_services', ''),
        }
        
        # Rendu du template avec images intégrées
        try:
            doc.render(contexte)
        except Exception as e:
            logger.error(f"Template rendering error: {e}")
            raise Exception(f"Erreur lors du rendu du template: {e}")
        
        # Sauvegarde (existant)
        nom_clean = f"DAT_{data.get('titre_projet', 'export')}".replace(" ", "_").replace("/", "-")
        nom_clean = "".join(c for c in nom_clean if c.isalnum() or c in ('_', '-'))
        
        chemin_docx = os.path.abspath(os.path.join(self.output_dir, f"{nom_clean}.docx"))
        doc.save(chemin_docx)
        
        # Nettoyage des lignes vides (existant)
        self.remove_empty_rows(chemin_docx)
        
        logger.info(f"DOCX generated with {len(schemas_processed)} schemas: {chemin_docx}")
        
        return chemin_docx, nom_clean
