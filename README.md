# Générateur de DAT (Document d'Architecture Technique)

Application web optimisée pour générer des Documents d'Architecture Technique au format DOCX, ODT et PDF.

## ✨ Caractéristiques

- 🚀 **Performance optimisée** avec système de cache intelligent
- 🐧 **Conçu pour Linux** avec LibreOffice headless
- 🔒 **Sécurisé** avec validation des entrées et support SSO
- 💾 **Auto-save** automatique toutes les 30 secondes
- 🎨 **Interface moderne** et intuitive
- 📱 **Responsive** pour mobile et tablette
- ⚡ **API REST** avec Flask
- 🔄 **Conversion optimisée** DOCX → ODT → PDF

## 📋 Prérequis

### Système Linux
- **OS**: Rocky Linux 9, Ubuntu 22.04, ou Debian 11+
- **Python**: 3.11+
- **Node.js**: 18+ (pour le frontend)
- **LibreOffice**: 7.0+ headless
- **Nginx**: 1.20+
- **Mémoire**: minimum 2 Go RAM
- **Espace disque**: 5 Go minimum

### Paquets système

**Rocky Linux / RHEL:**
```bash
sudo dnf install -y python3.11 python3.11-pip python3.11-devel \
                     nginx \
                     libreoffice-headless libreoffice-writer \
                     gcc git
```

**Ubuntu / Debian:**
```bash
sudo apt-get update
sudo apt-get install -y python3.11 python3.11-venv python3.11-dev \
                        nginx \
                        libreoffice-writer \
                        build-essential git
```

## 🚀 Installation Automatique

### Méthode 1: Script de déploiement (Recommandé)

```bash
# Cloner le projet
git clone https://github.com/votre-org/projet_dat_optimized.git
cd projet_dat_optimized

# Rendre le script exécutable
chmod +x deploy.sh

# Lancer le déploiement (root requis)
sudo ./deploy.sh
```

Le script effectue automatiquement:
- Installation des dépendances système
- Création de l'utilisateur `dat-app`
- Configuration de l'environnement Python
- Installation du service systemd
- Configuration de Nginx
- Configuration du firewall

### Méthode 2: Installation manuelle

#### 1. Backend

```bash
# Créer l'utilisateur applicatif
sudo useradd -r -s /bin/bash -d /opt/dat-generator -m dat-app

# Créer les répertoires
sudo mkdir -p /opt/dat-generator/{backend,frontend}
sudo mkdir -p /opt/dat-generator/backend/{output,cache,template}
sudo mkdir -p /var/log/dat-generator

# Copier les fichiers
sudo cp -r backend/* /opt/dat-generator/backend/

# Créer l'environnement virtuel Python
sudo su - dat-app
python3.11 -m venv /opt/dat-generator/venv
source /opt/dat-generator/venv/bin/activate

# Installer les dépendances
pip install --upgrade pip
pip install -r /opt/dat-generator/backend/requirements.txt
exit
```

#### 2. Template DAT

```bash
# Copier votre template Word
sudo cp dat_template.docx /opt/dat-generator/backend/template/
sudo chown dat-app:dat-app /opt/dat-generator/backend/template/dat_template.docx
```

#### 3. Service Systemd

```bash
# Copier le fichier service
sudo cp systemd/dat-generator.service /etc/systemd/system/

# Activer et démarrer le service
sudo systemctl daemon-reload
sudo systemctl enable dat-generator.service
sudo systemctl start dat-generator.service

# Vérifier le statut
sudo systemctl status dat-generator.service
```

#### 4. Nginx

```bash
# Copier la configuration
sudo cp nginx/dat-generator.conf /etc/nginx/sites-available/

# Activer le site (Debian/Ubuntu)
sudo ln -s /etc/nginx/sites-available/dat-generator.conf /etc/nginx/sites-enabled/

# Pour Rocky/RHEL, copier dans conf.d/
sudo cp nginx/dat-generator.conf /etc/nginx/conf.d/

# Tester la configuration
sudo nginx -t

# Redémarrer Nginx
sudo systemctl restart nginx
```

#### 5. Frontend

```bash
cd frontend

# Installer les dépendances
npm install

# Builder pour la production
npm run build

# Copier les fichiers buildés
sudo mkdir -p /opt/dat-generator/frontend/dist
sudo cp -r dist/* /opt/dat-generator/frontend/dist/
sudo chown -R dat-app:dat-app /opt/dat-generator/frontend
```

#### 6. Firewall

**FirewallD (Rocky/RHEL):**
```bash
sudo firewall-cmd --permanent --add-service=http
sudo firewall-cmd --permanent --add-service=https
sudo firewall-cmd --reload
```

**UFW (Ubuntu/Debian):**
```bash
sudo ufw allow 'Nginx Full'
```

## ⚙️ Configuration

### Backend

**Fichier**: `/opt/dat-generator/backend/app.py`

Variables d'environnement disponibles:
```bash
export FLASK_ENV=production
export FLASK_DEBUG=0
export MAX_CONTENT_LENGTH=16777216  # 16MB
```

### Nginx

**Fichier**: `/etc/nginx/sites-available/dat-generator.conf`

Points à personnaliser:
- `server_name`: votre nom de domaine
- Certificats SSL
- Headers SSO (X-Remote-User, etc.)

### Systemd

**Fichier**: `/etc/systemd/system/dat-generator.service`

Ajuster selon vos besoins:
- Nombre de workers Gunicorn (--workers)
- Timeout (--timeout)
- Limites de ressources (MemoryLimit, CPUQuota)

## 🔒 Configuration SSO

L'application supporte l'authentification via SSO en récupérant les headers HTTP.

**Exemple avec Nginx + Proxyma:**

```nginx
location /api/ {
    proxy_pass http://dat_backend;
    
    # Headers SSO
    proxy_set_header X-Remote-User $remote_user;
    proxy_set_header X-Remote-User-Name $http_x_forwarded_user_name;
    proxy_set_header X-Remote-User-Email $http_x_forwarded_user_email;
    proxy_set_header X-Remote-User-Unit $http_x_forwarded_user_unit;
}
```

**En développement** (sans SSO), l'application utilise un utilisateur par défaut.

## 📊 Monitoring

### Health Check

```bash
curl http://localhost/health
```

Retourne:
```json
{
  "status": "healthy",
  "timestamp": "2026-01-27T10:30:00",
  "checks": {
    "template": true,
    "output_dir": true,
    "libreoffice": true,
    "disk_space": true
  }
}
```

### Logs

**Logs systemd:**
```bash
sudo journalctl -u dat-generator -f
```

**Logs applicatifs:**
```bash
sudo tail -f /var/log/dat-generator/error.log
sudo tail -f /var/log/dat-generator/access.log
```

**Logs Nginx:**
```bash
sudo tail -f /var/log/nginx/dat-access.log
sudo tail -f /var/log/nginx/dat-error.log
```

### Statistiques du cache

```bash
curl -X GET http://localhost/api/cache-stats
```

## 🛠️ Maintenance

### Nettoyage du cache

**Automatique** (via cron):
```bash
# Ajouter dans crontab
0 2 * * * curl -X POST -H "Authorization: Bearer TOKEN" http://localhost/api/cleanup
```

**Manuel:**
```bash
sudo su - dat-app
cd /opt/dat-generator/backend
rm -f output/*
rm -f cache/*
```

### Mise à jour

```bash
# Sauvegarder le template
sudo cp /opt/dat-generator/backend/template/dat_template.docx /tmp/

# Mettre à jour le code
cd /opt/dat-generator
sudo -u dat-app git pull

# Réinstaller les dépendances si nécessaire
sudo su - dat-app
source venv/bin/activate
pip install -r backend/requirements.txt
exit

# Restaurer le template
sudo cp /tmp/dat_template.docx /opt/dat-generator/backend/template/

# Redémarrer le service
sudo systemctl restart dat-generator
```

### Backup

```bash
# Sauvegarder le template et les données
sudo tar -czf /backup/dat-generator-$(date +%Y%m%d).tar.gz \
    /opt/dat-generator/backend/template \
    /opt/dat-generator/backend/cache
```

## 🐛 Dépannage

### Le service ne démarre pas

```bash
# Vérifier les logs
sudo journalctl -u dat-generator -n 50

# Vérifier les permissions
sudo ls -la /opt/dat-generator/backend/
sudo ls -la /run/gunicorn-dat.sock

# Tester manuellement
sudo su - dat-app
cd /opt/dat-generator/backend
source ../venv/bin/activate
python app.py
```

### LibreOffice ne convertit pas

```bash
# Vérifier l'installation
libreoffice --version

# Tester une conversion manuelle
libreoffice --headless --convert-to pdf test.docx
```

### Erreur 502 Bad Gateway

```bash
# Vérifier que le backend écoute
sudo netstat -tunlp | grep gunicorn

# Vérifier les logs Nginx
sudo tail -f /var/log/nginx/dat-error.log

# Vérifier la socket Unix
sudo ls -la /run/gunicorn-dat.sock
```

## 📈 Performance

### Optimisations appliquées

- **Cache intelligent**: Les documents identiques ne sont générés qu'une fois
- **Conversions asynchrones**: Utilisation optimale de LibreOffice
- **Nettoyage automatique**: Suppression des fichiers anciens (>24h)
- **Compression Nginx**: Activation de gzip pour les assets statiques
- **Pool de workers**: 4 workers Gunicorn pour gérer le parallélisme

### Benchmarks

Sur un serveur Rocky Linux 9 (4 vCPU, 8Go RAM):

- **Génération DOCX**: ~2-3 secondes
- **Conversion ODT**: ~3-5 secondes
- **Conversion PDF**: ~5-8 secondes
- **Avec cache**: <500ms

## 🔐 Sécurité

### Mesures implémentées

- ✅ Validation stricte des entrées (bleach)
- ✅ Sanitisation du HTML
- ✅ Isolation utilisateur système (dat-app)
- ✅ Permissions restrictives
- ✅ Headers de sécurité HTTP
- ✅ Limite de taille d'upload (16MB)
- ✅ Timeouts configurés

### Recommandations

- [ ] Activer HTTPS avec certificats valides
- [ ] Configurer le SSO en production
- [ ] Mettre en place un WAF (ModSecurity)
- [ ] Activer SELinux en mode enforcing
- [ ] Configurer fail2ban
- [ ] Mettre en place des audits réguliers

## 📝 Licence

[Votre licence ici]

## 👥 Contributeurs

[Vos contributeurs ici]

## 📞 Support

Pour toute question ou problème:
- Email: support@votre-domaine.fr
- Issues GitHub: https://github.com/votre-org/projet_dat_optimized/issues
