#!/bin/bash
# Script de déploiement pour DAT Generator sur Linux
# Usage: sudo ./deploy.sh

set -e

# Couleurs pour les messages
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}Déploiement DAT Generator${NC}"
echo -e "${GREEN}========================================${NC}"

# Variables
APP_USER="dat-app"
APP_DIR="/opt/dat-generator"
VENV_DIR="$APP_DIR/venv"
LOG_DIR="/var/log/dat-generator"

# Vérifier root
if [ "$EUID" -ne 0 ]; then
    echo -e "${RED}Ce script doit être exécuté en tant que root${NC}"
    exit 1
fi

# Détecter la distribution
if [ -f /etc/os-release ]; then
    . /etc/os-release
    OS=$ID
    VERSION=$VERSION_ID
else
    echo -e "${RED}Impossible de détecter la distribution Linux${NC}"
    exit 1
fi

echo -e "${YELLOW}Distribution détectée: $OS $VERSION${NC}"

# ============================================================
# 1. Installation des dépendances système
# ============================================================

echo -e "\n${GREEN}[1/8] Installation des dépendances système...${NC}"


# Vérifier LibreOffice
if ! command -v libreoffice &> /dev/null; then
    echo -e "${RED}LibreOffice n'a pas pu être installé${NC}"
    exit 1
fi

echo -e "${GREEN}✓ Dépendances système installées${NC}"



# ============================================================
# 5. Configuration Python
# ============================================================

echo -e "\n${GREEN}[5/8] Configuration de l'environnement Python...${NC}"

# Créer le virtualenv
su - $APP_USER -c "python3 -m venv $VENV_DIR"

# Installer les dépendances
su - $APP_USER -c "$VENV_DIR/bin/pip install --upgrade pip setuptools wheel"
su - $APP_USER -c "$VENV_DIR/bin/pip install -r $APP_DIR/backend/requirements.txt"

echo -e "${GREEN}✓ Environnement Python configuré${NC}"

# ============================================================
# 6. Configuration Systemd
# ============================================================

#echo -e "\n${GREEN}[6/8] Configuration du service systemd...${NC}"

#cp systemd/dat-generator.service /etc/systemd/system/

#systemctl daemon-reload
#systemctl enable dat-generator.service

#echo -e "${GREEN}✓ Service systemd configuré${NC}"

# ============================================================
# Résumé
# ============================================================

echo -e "\n${GREEN}========================================${NC}"
echo -e "${GREEN}Déploiement terminé avec succès !${NC}"
echo -e "${GREEN}========================================${NC}"

echo -e "\n${YELLOW}Commandes utiles:${NC}"
echo -e "  - Statut du service:     ${GREEN}systemctl status dat-generator${NC}"
echo -e "  - Logs du service:       ${GREEN}journalctl -u dat-generator -f${NC}"
echo -e "  - Logs applicatifs:      ${GREEN}tail -f $LOG_DIR/error.log${NC}"
echo -e "  - Redémarrer:            ${GREEN}systemctl restart dat-generator${NC}"
echo -e "  - Health check:          ${GREEN}curl http://localhost/health${NC}"

echo -e "\n${YELLOW}Configuration à finaliser:${NC}"
echo -e "  1. Modifier ${GREEN}$APP_DIR/backend/template/dat_template.docx${NC}"
echo -e "  2. Configurer le certificat SSL dans ${GREEN}/etc/nginx/sites-available/dat-generator.conf${NC}"
echo -e "  3. Configurer le SSO (headers X-Remote-User*)"
echo -e "  4. Builder et déployer le frontend React"

echo -e "\n${GREEN}Pour builder le frontend:${NC}"
echo -e "  cd frontend"
echo -e "  npm install"
echo -e "  npm run build"
echo -e "  sudo cp -r dist/* $APP_DIR/frontend/dist/"
