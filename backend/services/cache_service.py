#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Service de cache pour optimiser les conversions
Optimisé pour gérer efficacement les images Base64 volumineuses
"""

import os
import hashlib
import json
import time
import logging
import copy
from pathlib import Path

logger = logging.getLogger(__name__)

CACHE_DIR = "cache"


class CacheService:
    """Service de gestion du cache des documents avec optimisations avancées"""
    
    def __init__(self):
        self.cache_dir = CACHE_DIR
        self._ensure_cache_dir()
    
    def _ensure_cache_dir(self):
        """Crée le répertoire de cache"""
        if not os.path.exists(self.cache_dir):
            os.makedirs(self.cache_dir)
            logger.info(f"Cache directory created: {self.cache_dir}")
    
    def generate_cache_key(self, data):
        """
        Génère une clé de cache optimisée avec empreinte des images.
        Utilise le hachage du contenu des images plutôt que leur exclusion
        pour garantir l'invalidation lors de modifications d'images.
        """
        try:
            # Copie profonde pour éviter de modifier l'original
            data_copy = self._create_cache_optimized_copy(data)
            
            # Sérialisation déterministe
            data_str = json.dumps(data_copy, sort_keys=True, ensure_ascii=False)
            
            # Génération de la clé MD5
            cache_key = hashlib.md5(data_str.encode('utf-8')).hexdigest()
            
            logger.debug(f"Cache key generated: {cache_key}")
            return cache_key
            
        except Exception as e:
            logger.error(f"Error generating cache key: {e}")
            # Fallback sécurisé : timestamp unique
            return f"fallback_{int(time.time())}_{hash(str(data))}"
    
    def _create_cache_optimized_copy(self, data):
        """
        Crée une copie optimisée des données en remplaçant les images Base64 
        par leurs empreintes MD5 pour une génération de clé efficace.
        """
        if not isinstance(data, dict):
            return data
        
        data_copy = copy.deepcopy(data)
        
        # 1. Optimisation du schéma d'architecture principal
        if data_copy.get('schema_architecture_img'):
            content = data_copy['schema_architecture_img']
            if len(content) > 100:  # Seulement pour les vraies images
                data_copy['schema_architecture_img'] = f"IMG_HASH_{hashlib.md5(content.encode('utf-8')).hexdigest()}"
        
        # 2. Optimisation des schémas fonctionnels multiples
        if 'schemas' in data_copy and isinstance(data_copy['schemas'], list):
            for schema in data_copy['schemas']:
                if schema.get('image_data') and len(schema['image_data']) > 100:
                    content = schema['image_data']
                    schema['image_data'] = f"IMG_HASH_{hashlib.md5(content.encode('utf-8')).hexdigest()}"
        
        # 3. Gestion d'autres champs Base64 potentiels
        for key, value in data_copy.items():
            if isinstance(value, str) and len(value) > 1000:
                # Détection heuristique de contenu Base64
                if 'data:image' in value or (value.startswith('iVBOR') or value.startswith('/9j/')):
                    data_copy[key] = f"LARGE_DATA_HASH_{hashlib.md5(value.encode('utf-8')).hexdigest()}"
        
        return data_copy
    
    def get_cached_file(self, cache_key, file_format):
        """Récupère un fichier depuis le cache avec métriques détaillées"""
        cache_path = os.path.join(self.cache_dir, f"{cache_key}.{file_format}")
        
        if os.path.exists(cache_path):
            # Vérification de l'âge avec logging détaillé
            file_age = time.time() - os.path.getmtime(cache_path)
            max_age = 24 * 3600  # 24 heures
            
            if file_age < max_age:
                file_size_mb = os.path.getsize(cache_path) / (1024 * 1024)
                logger.info(f"Cache hit: {cache_key}.{file_format} (age: {file_age/3600:.1f}h, size: {file_size_mb:.2f}MB)")
                return cache_path
            else:
                # Nettoyage automatique des fichiers expirés
                try:
                    os.remove(cache_path)
                    logger.info(f"Cache expired and removed: {cache_key}.{file_format} (age: {file_age/3600:.1f}h)")
                except Exception as e:
                    logger.warning(f"Failed to remove expired cache: {e}")
        
        logger.info(f"Cache miss: {cache_key}.{file_format}")
        return None
    
    def cache_file(self, cache_key, file_path, file_format):
        """Met un fichier en cache avec validation et métriques"""
        if not os.path.exists(file_path):
            logger.warning(f"Cannot cache non-existent file: {file_path}")
            return False
        
        cache_path = os.path.join(self.cache_dir, f"{cache_key}.{file_format}")
        
        try:
            # Vérification de l'espace disque avant copie
            source_size = os.path.getsize(file_path)
            available_space = self._get_available_space()
            
            if source_size > available_space:
                logger.warning(f"Insufficient disk space for caching: need {source_size/1024/1024:.2f}MB, available {available_space/1024/1024:.2f}MB")
                return False
            
            # Copie sécurisée avec vérification
            import shutil
            shutil.copy2(file_path, cache_path)
            
            # Vérification de l'intégrité
            if os.path.getsize(cache_path) != source_size:
                os.remove(cache_path)
                logger.error(f"Cache file corruption detected, removed: {cache_key}.{file_format}")
                return False
            
            file_size_mb = source_size / (1024 * 1024)
            logger.info(f"File successfully cached: {cache_key}.{file_format} ({file_size_mb:.2f}MB)")
            
            return True
            
        except Exception as e:
            logger.error(f"Cache error for {cache_key}.{file_format}: {e}")
            # Nettoyage en cas d'erreur
            if os.path.exists(cache_path):
                try:
                    os.remove(cache_path)
                except:
                    pass
            return False
    
    def _get_available_space(self):
        """Retourne l'espace disque disponible en bytes"""
        try:
            import shutil
            return shutil.disk_usage(self.cache_dir).free
        except:
            return float('inf')  # En cas d'erreur, assume espace illimité
    
    def cleanup_old_files(self, max_age_hours=24):
        """Nettoie les fichiers anciens avec métriques détaillées"""
        if not os.path.exists(self.cache_dir):
            logger.warning("Cache directory does not exist, nothing to clean")
            return 0
        
        deleted_count = 0
        freed_space_mb = 0
        now = time.time()
        max_age_seconds = max_age_hours * 3600
        
        try:
            for filename in os.listdir(self.cache_dir):
                file_path = os.path.join(self.cache_dir, filename)
                
                if os.path.isfile(file_path):
                    file_age = now - os.path.getmtime(file_path)
                    
                    if file_age > max_age_seconds:
                        try:
                            file_size = os.path.getsize(file_path)
                            os.remove(file_path)
                            deleted_count += 1
                            freed_space_mb += file_size / (1024 * 1024)
                            logger.info(f"Deleted expired cache: {filename} (age: {file_age/3600:.1f}h)")
                        except Exception as e:
                            logger.warning(f"Failed to delete {filename}: {e}")
            
            if deleted_count > 0:
                logger.info(f"Cache cleanup completed: {deleted_count} files deleted, {freed_space_mb:.2f}MB freed")
            
        except Exception as e:
            logger.error(f"Cache cleanup error: {e}")
        
        return deleted_count
    
    def get_cache_stats(self):
        """Statistiques détaillées du cache avec analyse par format"""
        if not os.path.exists(self.cache_dir):
            return {
                "total_files": 0,
                "total_size_mb": 0,
                "oldest_file_age_hours": 0,
                "formats": {},
                "status": "cache_dir_missing"
            }
        
        total_files = 0
        total_size = 0
        oldest_age = 0
        now = time.time()
        formats = {}
        
        try:
            for filename in os.listdir(self.cache_dir):
                file_path = os.path.join(self.cache_dir, filename)
                
                if os.path.isfile(file_path):
                    total_files += 1
                    file_size = os.path.getsize(file_path)
                    total_size += file_size
                    
                    # Calcul de l'âge
                    file_age = now - os.path.getmtime(file_path)
                    if file_age > oldest_age:
                        oldest_age = file_age
                    
                    # Statistiques par format
                    ext = filename.split('.')[-1].lower() if '.' in filename else 'unknown'
                    if ext not in formats:
                        formats[ext] = {'count': 0, 'size_mb': 0}
                    formats[ext]['count'] += 1
                    formats[ext]['size_mb'] += file_size / (1024 * 1024)
            
            # Calcul de l'espace disponible
            available_space_mb = self._get_available_space() / (1024 * 1024)
            
            return {
                "total_files": total_files,
                "total_size_mb": round(total_size / (1024 * 1024), 2),
                "oldest_file_age_hours": round(oldest_age / 3600, 2),
                "available_space_mb": round(available_space_mb, 2),
                "formats": {
                    fmt: {
                        'count': data['count'],
                        'size_mb': round(data['size_mb'], 2),
                        'avg_size_mb': round(data['size_mb'] / data['count'], 2)
                    }
                    for fmt, data in formats.items()
                },
                "status": "healthy"
            }
            
        except Exception as e:
            logger.error(f"Error getting cache stats: {e}")
            return {
                "total_files": 0,
                "total_size_mb": 0,
                "oldest_file_age_hours": 0,
                "formats": {},
                "error": str(e),
                "status": "error"
            }
    
    def invalidate_cache(self, cache_key=None):
        """
        Invalide sélectivement le cache
        """
        if cache_key:
            # Invalidation ciblée
            deleted = 0
            for ext in ['docx', 'odt', 'pdf']:
                cache_path = os.path.join(self.cache_dir, f"{cache_key}.{ext}")
                if os.path.exists(cache_path):
                    try:
                        os.remove(cache_path)
                        deleted += 1
                        logger.info(f"Cache invalidated: {cache_key}.{ext}")
                    except Exception as e:
                        logger.warning(f"Failed to invalidate cache {cache_key}.{ext}: {e}")
            return deleted
        else:
            # Invalidation complète
            return self.cleanup_old_files(max_age_hours=0)
