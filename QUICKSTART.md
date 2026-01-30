# 🚀 Guide de Démarrage Rapide - DAT Generator

## Installation en 5 minutes

### Étape 1: Préparer le système

```bash
# Sur Rocky Linux 9
sudo dnf install -y git python3.11 nginx libreoffice-headless

# Sur Ubuntu 22.04
sudo apt-get update && sudo apt-get install -y git python3.11 nginx libreoffice-writer
```

### Étape 2: Cloner et déployer

```bash
git clone [URL_VOTRE_REPO] /tmp/dat-generator
cd /tmp/dat-generator
chmod +x deploy.sh
sudo ./deploy.sh
```

⏱️ **Temps d'installation**: ~5-10 minutes

### Étape 3: Ajouter votre template

```bash
sudo cp votre_template.docx /opt/dat-generator/backend/template/dat_template.docx
sudo chown dat-app:dat-app /opt/dat-generator/backend/template/dat_template.docx
```

### Étape 4: Builder le frontend

```bash
cd /tmp/dat-generator/frontend
npm install
npm run build
sudo cp -r dist/* /opt/dat-generator/frontend/dist/
```

### Étape 5: Tester

```bash
# Health check
curl http://localhost/health

# Accéder à l'interface
# Ouvrir dans le navigateur: http://votre-serveur/
```

---

## 🎯 Configuration Production

### 1. SSL/HTTPS

```bash
# Générer un certificat auto-signé (dev uniquement)
sudo openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout /etc/ssl/private/dat-generator.key \
  -out /etc/ssl/certs/dat-generator.crt

# En production, utiliser Let's Encrypt
sudo certbot --nginx -d votre-domaine.fr
```

### 2. Configurer le domaine

```bash
sudo nano /etc/nginx/sites-available/dat-generator.conf

# Modifier:
# server_name dat.votre-domaine.fr;

sudo nginx -t && sudo systemctl reload nginx
```

### 3. Configurer le SSO

Éditer la configuration Nginx pour injecter les headers SSO:

```nginx
location /api/ {
    # Headers SSO depuis votre authentification
    proxy_set_header X-Remote-User $remote_user;
    proxy_set_header X-Remote-User-Name $http_x_forwarded_user_name;
    # ...
}
```

---

## 📋 Checklist Post-Installation

- [ ] Service systemd actif: `systemctl status dat-generator`
- [ ] Nginx actif: `systemctl status nginx`
- [ ] Health check OK: `curl http://localhost/health`
- [ ] Template DAT présent: `ls -la /opt/dat-generator/backend/template/`
- [ ] Logs accessibles: `tail -f /var/log/dat-generator/error.log`
- [ ] Frontend accessible dans le navigateur
- [ ] Génération DOCX fonctionnelle
- [ ] Génération ODT fonctionnelle
- [ ] Génération PDF fonctionnelle

---

## 🐛 Problèmes Courants

### Le service ne démarre pas

```bash
# Vérifier les logs
sudo journalctl -u dat-generator -n 50

# Vérifier les permissions
sudo chown -R dat-app:dat-app /opt/dat-generator/backend/

# Redémarrer
sudo systemctl restart dat-generator
```

### Erreur 502 Bad Gateway

```bash
# Vérifier que Gunicorn écoute
sudo netstat -tunlp | grep gunicorn

# Si pas de résultat, vérifier les logs
sudo journalctl -u dat-generator -f
```

### LibreOffice ne convertit pas

```bash
# Tester manuellement
sudo su - dat-app
cd /opt/dat-generator/backend/output
echo "Test" > test.txt
libreoffice --headless --convert-to pdf test.txt
```

### Frontend ne se charge pas

```bash
# Vérifier que les fichiers sont présents
ls -la /opt/dat-generator/frontend/dist/

# Vérifier les permissions
sudo chown -R dat-app:dat-app /opt/dat-generator/frontend/

# Vérifier les logs Nginx
sudo tail -f /var/log/nginx/dat-error.log
```

---

## 🔄 Commandes Utiles

```bash
# Redémarrer l'application
sudo systemctl restart dat-generator

# Voir les logs en temps réel
sudo journalctl -u dat-generator -f

# Nettoyer le cache
sudo rm -f /opt/dat-generator/backend/cache/*
sudo rm -f /opt/dat-generator/backend/output/*

# Vérifier l'espace disque
df -h /opt/dat-generator

# Vérifier la mémoire
free -h

# Voir les processus Gunicorn
ps aux | grep gunicorn
```

---

## 📞 Support

Si vous rencontrez des problèmes:

1. **Vérifier les logs**: `sudo journalctl -u dat-generator -n 100`
2. **Tester le health check**: `curl http://localhost/health`
3. **Consulter la documentation complète**: `README.md`
4. **Référence des champs**: `FIELDS_REFERENCE.md`

---

## 🎉 Prêt à utiliser !

Votre générateur de DAT est maintenant opérationnel.

**URL d'accès**: http://votre-serveur/

Bon travail ! 🚀
