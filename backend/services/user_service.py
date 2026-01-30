#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Service de gestion des utilisateurs
Compatible avec SSO (Proxyma, Keycloak, etc.)
"""

import logging

logger = logging.getLogger(__name__)


class UserService:
    """Service de gestion des informations utilisateur"""
    
    def get_user_from_headers(self, headers):
        """
        Récupère les informations utilisateur depuis les headers HTTP
        
        En production avec Nginx + SSO, les headers peuvent être:
        - X-Remote-User: uid de l'utilisateur
        - X-Remote-User-Name: nom complet
        - X-Remote-User-Email: email
        - X-Remote-User-Groups: groupes (séparés par ;)
        
        Configuration Nginx exemple:
        proxy_set_header X-Remote-User $remote_user;
        proxy_set_header X-Remote-User-Name $http_x_forwarded_user_name;
        """
        
        # Récupérer depuis les headers
        uid = headers.get('X-Remote-User', '')
        nom_complet = headers.get('X-Remote-User-Name', '')
        email = headers.get('X-Remote-User-Email', '')
        unite = headers.get('X-Remote-User-Unit', '')
        groups = headers.get('X-Remote-User-Groups', '').split(';') if headers.get('X-Remote-User-Groups') else []
        
        # Mode développement: utiliser des valeurs par défaut
        if not uid:
            logger.warning("No user info in headers, using development defaults")
            return self._get_development_user()
        
        user_info = {
            "uid": uid,
            "nom_complet": nom_complet or uid,
            "email": email,
            "unite": unite,
            "groups": groups,
            "is_authenticated": True
        }
        
        logger.info(f"User authenticated: {uid}")
        
        return user_info
    
    def _get_development_user(self):
        """Retourne un utilisateur de développement"""
        return {
            "uid": "dev.user",
            "nom_complet": "Utilisateur Développement",
            "prenom": "Utilisateur",
            "nom": "Développement",
            "email": "dev@example.com",
            "unite": "Section Hébergement - DEV",
            "groups": ["developers"],
            "is_authenticated": True
        }
    
    def has_permission(self, user_info, permission):
        """Vérifie si l'utilisateur a une permission"""
        # À implémenter selon vos besoins
        # Exemple: vérifier les groupes
        
        permission_map = {
            "admin": ["admins", "admin_dat"],
            "cleanup": ["admins", "maintenance"],
            "generate": ["*"]  # Tous les utilisateurs authentifiés
        }
        
        required_groups = permission_map.get(permission, [])
        
        if "*" in required_groups:
            return user_info.get("is_authenticated", False)
        
        user_groups = user_info.get("groups", [])
        
        return any(group in required_groups for group in user_groups)
