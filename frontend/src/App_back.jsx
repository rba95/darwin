import { useState, useEffect } from 'react';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import './App.css';
import referentiel from './referentiel.json';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// ============================================
// COMPOSANT PRÉVISUALISATION PDF
// ============================================

const PreviewPanel = ({ formData, onClose }) => {
  const [pdfUrl, setPdfUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const generatePreview = async () => {
    if (!formData.titre_projet) {
      setError("Le titre du projet est requis pour la prévisualisation");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_URL}/api/preview-pdf`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `Erreur ${response.status}`);
      }

      const blob = await response.blob();
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
      const url = URL.createObjectURL(blob);
      setPdfUrl(url);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    generatePreview();
    return () => pdfUrl && URL.revokeObjectURL(pdfUrl);
  }, []);

  return (
    <div className="preview-panel">
      <div className="preview-header">
        <div className="preview-title">
          <h3>📄 Aperçu PDF</h3>
          <p>Prévisualisation en temps réel</p>
        </div>

        <div className="preview-actions">
          <button
            onClick={generatePreview}
            disabled={loading || !formData.titre_projet}
            className="btn btn-primary"
            style={{ padding: 'var(--space-sm) var(--space-md)', fontSize: '0.875rem' }}
          >
            {loading ? '⏳ Génération...' : '🔄 Actualiser'}
          </button>
          <button onClick={onClose} className="btn-close">✕</button>
        </div>
      </div>

      <div className="preview-body">
        {loading && (
          <div className="preview-state">
            <div className="spinner-large"></div>
            <h4>Génération du PDF...</h4>
            <p>Traitement du template en cours</p>
          </div>
        )}

        {error && !loading && (
          <div className="preview-state error">
            <div className="error-icon">⚠️</div>
            <h4>Erreur de génération</h4>
            <p>{error}</p>
            <button onClick={generatePreview} className="btn btn-secondary">
              Réessayer
            </button>
          </div>
        )}

        {pdfUrl && !loading && (
          <iframe
            src={`${pdfUrl}#toolbar=0&navpanes=0&scrollbar=1`}
            className="preview-iframe"
            title="Prévisualisation PDF"
          />
        )}
      </div>

      <div className="preview-footer">
        <div className="preview-info">
          💡 <strong>Astuce :</strong> Actualisez après chaque modification importante
        </div>
        {pdfUrl && (
          <div className="preview-status">✓ Prévisualisation à jour</div>
        )}
      </div>
    </div>
  );
};

// ============================================
// TES COMPOSANTS EXISTANTS (TechnoSelector, VMBuilder, TableauDynamique)
// ============================================

const TechnoSelector = ({ category, selected, onChange }) => {
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customVersion, setCustomVersion] = useState('');

  const items = referentiel[category]?.valides || [];

  const toggleItem = (item) => {
    const isSelected = selected.some(s =>
      s.nom === item.nom && s.version === item.version
    );

    if (isSelected) {
      onChange(selected.filter(s =>
        !(s.nom === item.nom && s.version === item.version)
      ));
    } else {
      onChange([...selected, { ...item, category }]);
    }
  };

  const addCustomItem = () => {
    if (customName.trim()) {
      const customItem = {
        nom: customName,
        version: customVersion,
        statut: 'assujetti',
        custom: true,
        category
      };
      onChange([...selected, customItem]);
      setCustomName('');
      setCustomVersion('');
      setShowCustomInput(false);
    }
  };

  return (
    <div className="form-group">
      <div className="techno-grid">
        {items.map((item, index) => {
          const isSelected = selected.some(s =>
            s.nom === item.nom && s.version === item.version
          );

          return (
            <div
              key={index}
              className={`techno-chip ${isSelected ? 'selected' : ''}`}
              onClick={() => toggleItem(item)}
              title={`${item.statut} - ${item.nom} ${item.version}`}
            >
              <span className={`status-indicator status-${item.statut}`}></span>
              <span>{item.nom}</span>
              {item.version && (
                <span style={{ opacity: 0.8, fontSize: '0.85em' }}>
                  v{item.version}
                </span>
              )}
            </div>
          );
        })}

        <div
          className="techno-chip custom"
          onClick={() => setShowCustomInput(true)}
        >
          <span>+ Autre technologie</span>
        </div>
      </div>

      {showCustomInput && (
        <div style={{
          marginTop: 'var(--space-md)',
          display: 'flex',
          gap: 'var(--space-sm)',
          flexWrap: 'wrap'
        }}>
          <input
            className="form-input"
            style={{ flex: '1 1 200px' }}
            placeholder="Nom de la technologie..."
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            autoFocus
          />
          <input
            className="form-input"
            style={{ flex: '0 1 100px' }}
            placeholder="Version"
            value={customVersion}
            onChange={(e) => setCustomVersion(e.target.value)}
          />
          <button className="btn btn-primary" onClick={addCustomItem}>
            Ajouter
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => {
              setShowCustomInput(false);
              setCustomName('');
              setCustomVersion('');
            }}
          >
            Annuler
          </button>
        </div>
      )}

      {selected.some(s => s.statut === 'assujetti' || s.custom) && (
        <div style={{
          marginTop: 'var(--space-md)',
          padding: 'var(--space-md)',
          background: 'var(--warning-100)',
          border: '1px solid var(--warning-300)',
          borderRadius: 'var(--radius-md)',
          fontSize: '0.875rem',
          display: 'flex',
          gap: 'var(--space-sm)',
          alignItems: 'center'
        }}>
          <span style={{ fontSize: '1.2rem' }}>⚠️</span>
          <span>
            <strong>Attention :</strong> Une ou plusieurs technologies nécessitent une validation RDSI.
          </span>
        </div>
      )}
    </div>
  );
};

const VMBuilder = ({ vms, setVms }) => {
  const osOptions = referentiel.os?.valides || [];

  const updateVM = (index, field, value) => {
    const newVms = [...vms];
    newVms[index][field] = value;
    setVms(newVms);
  };

  const addVM = () => {
    const newVM = {
      nom: `VM-${vms.length + 1}`,
      environnement: 'PROD',
      os: 'Rocky Linux 9',
      role: '',
      cpu: 2,
      ram: 4,
      stockage: 50,
      resilience: 'Aucune'
    };
    setVms([...vms, newVM]);
  };

  const removeVM = (index) => {
    if (vms.length > 1) {
      setVms(vms.filter((_, i) => i !== index));
    }
  };

  const duplicateVM = (index) => {
    const vmToDuplicate = { ...vms[index], nom: `${vms[index].nom}-copie` };
    const newVms = [...vms];
    newVms.splice(index + 1, 0, vmToDuplicate);
    setVms(newVms);
  };

  const environnements = ['PROD', 'PRE-PROD', 'QUALIF', 'DEV', 'FORMATION'];
  const roles = [
    'Serveur Frontend',
    'Serveur Backend / API',
    'Serveur Base de données',
    'Reverse Proxy / Load Balancer',
    'Serveur de traitement / Batch',
    'Serveur de monitoring',
    'Autre'
  ];
  const resilienceOptions = ['Aucune', 'Actif/Actif', 'Actif/Passif'];

  return (
    <div>
      {vms.map((vm, index) => (
        <div key={index} className="vm-card">
          <div className="vm-header">
            <h3 className="vm-title">
              {vm.nom || `Machine Virtuelle #${index + 1}`}
            </h3>
            <div style={{ display: 'flex', gap: 'var(--space-sm)' }}>
              <button
                className="btn btn-secondary"
                style={{ padding: 'var(--space-sm) var(--space-md)' }}
                onClick={() => duplicateVM(index)}
                title="Dupliquer cette VM"
              >
                📋 Dupliquer
              </button>
              {vms.length > 1 && (
                <button
                  className="btn btn-danger"
                  onClick={() => removeVM(index)}
                >
                  Supprimer
                </button>
              )}
            </div>
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Nom de la VM *</label>
              <input
                className="form-input"
                value={vm.nom}
                onChange={(e) => updateVM(index, 'nom', e.target.value)}
                placeholder="Ex: vm-frontend-01"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Environnement</label>
              <select
                className="form-select"
                value={vm.environnement}
                onChange={(e) => updateVM(index, 'environnement', e.target.value)}
              >
                {environnements.map(env => (
                  <option key={env} value={env}>{env}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Rôle</label>
              <select
                className="form-select"
                value={vm.role}
                onChange={(e) => updateVM(index, 'role', e.target.value)}
              >
                <option value="">-- Sélectionner un rôle --</option>
                {roles.map(role => (
                  <option key={role} value={role}>{role}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Système d'exploitation</label>
              <select
                className="form-select"
                value={vm.os}
                onChange={(e) => updateVM(index, 'os', e.target.value)}
              >
                {osOptions.map((os, i) => (
                  <option key={i} value={`${os.nom} ${os.version}`}>
                    {os.nom} {os.version} {os.statut === 'recommande' ? '⭐' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Résilience</label>
              <select
                className="form-select"
                value={vm.resilience}
                onChange={(e) => updateVM(index, 'resilience', e.target.value)}
              >
                {resilienceOptions.map(option => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-grid" style={{ marginTop: 'var(--space-xl)' }}>
            <div className="slider-container">
              <div className="slider-header">
                <label className="form-label">CPU (vCores)</label>
                <span className="slider-value">{vm.cpu} vCPU</span>
              </div>
              <input
                type="range"
                min="1"
                max="32"
                step="1"
                value={vm.cpu}
                onChange={(e) => updateVM(index, 'cpu', parseInt(e.target.value))}
                className="range-slider"
              />
            </div>

            <div className="slider-container">
              <div className="slider-header">
                <label className="form-label">Mémoire RAM</label>
                <span className="slider-value">{vm.ram} Go</span>
              </div>
              <input
                type="range"
                min="2"
                max="128"
                step="2"
                value={vm.ram}
                onChange={(e) => updateVM(index, 'ram', parseInt(e.target.value))}
                className="range-slider"
              />
            </div>

            <div className="slider-container">
              <div className="slider-header">
                <label className="form-label">Stockage</label>
                <span className="slider-value">{vm.stockage} Go</span>
              </div>
              <input
                type="range"
                min="20"
                max="1000"
                step="10"
                value={vm.stockage}
                onChange={(e) => updateVM(index, 'stockage', parseInt(e.target.value))}
                className="range-slider"
              />
            </div>
          </div>
        </div>
      ))}

      <button className="btn btn-success" onClick={addVM} style={{ width: '100%' }}>
        + Ajouter une machine virtuelle
      </button>
    </div>
  );
};

const TableauDynamique = ({ colonnes, data, setData }) => {
  const ajouterLigne = () => {
    const nouvelleLigne = {};
    colonnes.forEach(col => nouvelleLigne[col.key] = '');
    setData([...data, nouvelleLigne]);
  };

  const supprimerLigne = (index) => {
    if (data.length === 1) {
      alert('⚠️ Impossible de supprimer la dernière ligne');
      return;
    }
    setData(data.filter((_, i) => i !== index));
  };

  const dupliquerLigne = (index) => {
    const ligneADupliquer = { ...data[index] };
    const newData = [...data];
    newData.splice(index + 1, 0, ligneADupliquer);
    setData(newData);
  };

  const modifierLigne = (index, key, value) => {
    const newData = [...data];
    newData[index][key] = value;
    setData(newData);
  };

  return (
    <div style={{ overflowX: 'auto', marginTop: 'var(--space-md)' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            {colonnes.map(col => (
              <th key={col.key} style={{
                padding: 'var(--space-md)',
                background: 'var(--primary-600)',
                color: 'white',
                textAlign: 'left',
                fontSize: '0.875rem',
                fontWeight: '600'
              }}>
                {col.label}
              </th>
            ))}
            <th style={{
              padding: 'var(--space-md)',
              background: 'var(--primary-600)',
              color: 'white',
              width: '120px',
              textAlign: 'center'
            }}>
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {data.map((ligne, index) => (
            <tr key={index} style={{
              background: index % 2 === 0 ? 'var(--surface-card)' : 'var(--gray-50)',
            }}>
              {colonnes.map(col => (
                <td key={col.key} style={{ padding: 'var(--space-sm)' }}>
                  {col.type === 'textarea' ? (
                    <textarea
                      className="form-textarea"
                      style={{ minHeight: '60px', fontSize: '0.875rem' }}
                      value={ligne[col.key] || ''}
                      onChange={(e) => modifierLigne(index, col.key, e.target.value)}
                      placeholder={col.placeholder}
                    />
                  ) : col.type === 'select' ? (
                    <select
                      className="form-select"
                      style={{ fontSize: '0.875rem' }}
                      value={ligne[col.key] || ''}
                      onChange={(e) => modifierLigne(index, col.key, e.target.value)}
                    >
                      <option value="">-- Sélectionner --</option>
                      {col.options?.map((opt, i) => (
                        <option key={i} value={opt}>{opt}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      className="form-input"
                      style={{ fontSize: '0.875rem' }}
                      type="text"
                      value={ligne[col.key] || ''}
                      onChange={(e) => modifierLigne(index, col.key, e.target.value)}
                      placeholder={col.placeholder}
                    />
                  )}
                </td>
              ))}
              <td style={{ padding: 'var(--space-sm)' }}>
                <div style={{
                  display: 'flex',
                  gap: 'var(--space-xs)',
                  justifyContent: 'center'
                }}>
                  <button
                    onClick={() => dupliquerLigne(index)}
                    title="Dupliquer cette ligne"
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      padding: 'var(--space-xs)',
                      fontSize: '1.1rem'
                    }}
                  >
                    📋
                  </button>
                  <button
                    className="btn btn-danger"
                    style={{
                      padding: 'var(--space-xs) var(--space-sm)',
                      fontSize: '0.875rem'
                    }}
                    onClick={() => supprimerLigne(index)}
                  >
                    ✕
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <button
        className="btn btn-primary"
        onClick={ajouterLigne}
        style={{ marginTop: 'var(--space-md)', width: '100%' }}
      >
        + Ajouter une ligne
      </button>
    </div>
  );
};

// ============================================
// COMPOSANT UPLOAD IMAGE SOPHISTIQUÉ
// ============================================
const ImageUploader = ({ label, image, onChange, onDelete, maxSizeMB = 5 }) => {
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);

  const processFile = (file) => {
    if (!file.type.startsWith('image/')) {
      alert('⚠️ Seules les images sont acceptées (PNG, JPG, GIF, WEBP)');
      return;
    }

    const maxSize = maxSizeMB * 1024 * 1024;
    if (file.size > maxSize) {
      alert(`⚠️ Image trop volumineuse (max ${maxSizeMB}MB). Taille: ${(file.size / 1024 / 1024).toFixed(1)}MB`);
      return;
    }

    setUploading(true);
    const reader = new FileReader();
    reader.onloadend = () => {
      onChange(reader.result);
      setUploading(false);
    };
    reader.onerror = () => {
      alert('❌ Erreur lors de la lecture du fichier');
      setUploading(false);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      processFile(files[0]);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      processFile(file);
    }
  };

  return (
    <div className="form-group">
      <label className="form-label">{label}</label>

      {!image ? (
        <div
          style={{
            border: `2px dashed ${dragOver ? 'var(--primary-500)' : 'var(--gray-300)'}`,
            borderRadius: 'var(--radius-lg)',
            padding: 'var(--space-xl)',
            textAlign: 'center',
            background: dragOver ? 'var(--primary-50)' : 'var(--gray-50)',
            cursor: 'pointer',
            position: 'relative',
            transition: 'var(--transition-base)'
          }}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
        >
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            disabled={uploading}
            style={{
              position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
              opacity: 0, cursor: 'pointer'
            }}
          />

          {uploading ? (
            <>
              <div className="spinner-large"></div>
              <p style={{ color: 'var(--primary-600)' }}>Traitement de l'image...</p>
            </>
          ) : (
            <>
              <div style={{ fontSize: '3rem', marginBottom: 'var(--space-md)' }}>
                {dragOver ? '📥' : '🖼️'}
              </div>
              <p style={{ color: 'var(--gray-700)', fontWeight: '500' }}>
                Cliquez ou glissez une image ici
              </p>
              <p style={{ fontSize: '0.85rem', color: 'var(--gray-500)', marginTop: 'var(--space-sm)' }}>
                PNG, JPG, GIF, WEBP (Max {maxSizeMB}MB)
              </p>
            </>
          )}
        </div>
      ) : (
        <div style={{
          position: 'relative',
          display: 'inline-block',
          border: '2px solid var(--gray-200)',
          borderRadius: 'var(--radius-lg)',
          overflow: 'hidden',
          maxWidth: '100%'
        }}>
          <img
            src={image}
            alt="Aperçu"
            style={{
              maxWidth: '100%',
              maxHeight: '400px',
              display: 'block'
            }}
          />
          <button
            onClick={onDelete}
            className="btn btn-danger"
            style={{
              position: 'absolute',
              top: 'var(--space-sm)',
              right: 'var(--space-sm)',
              padding: 'var(--space-xs)',
              fontSize: '0.875rem'
            }}
            title="Supprimer l'image"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
};

// ============================================
// COMPOSANT GESTIONNAIRE DE SCHÉMAS FONCTIONNELS
// ============================================
const SchemaManager = ({ schemas, setSchemas, schemaDescription, setSchemaDescription }) => {
  const addSchema = () => {
    setSchemas([...schemas, {
      id: Date.now(),
      titre: '',
      description: '',
      image_data: ''
    }]);
  };

  const updateSchema = (id, field, value) => {
    setSchemas(schemas.map(s =>
      s.id === id ? { ...s, [field]: value } : s
    ));
  };

  const removeSchema = (id) => {
    if (schemas.length === 1) {
      alert('⚠️ Impossible de supprimer le dernier schéma');
      return;
    }
    if (window.confirm('Voulez-vous vraiment supprimer ce schéma ?')) {
      setSchemas(schemas.filter(s => s.id !== id));
    }
  };

  const duplicateSchema = (index) => {
    const schemaToDuplicate = {
      ...schemas[index],
      id: Date.now(),
      titre: `${schemas[index].titre} (copie)`
    };
    const newSchemas = [...schemas];
    newSchemas.splice(index + 1, 0, schemaToDuplicate);
    setSchemas(newSchemas);
  };

  return (
    <div>
      {/* Description générale des schémas */}
      <div className="form-group" style={{
        background: 'var(--primary-50)',
        padding: 'var(--space-lg)',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--primary-200)',
        marginBottom: 'var(--space-xl)'
      }}>
        <label className="form-label">📋 Description générale des schémas fonctionnels</label>
        <div className="form-hint">
          Contexte global expliquant l'ensemble des schémas fonctionnels de l'application
        </div>
        <ReactQuill
          theme="snow"
          value={schemaDescription}
          onChange={setSchemaDescription}
          style={{ minHeight: '100px', background: 'white', borderRadius: 'var(--radius-md)' }}
        />
      </div>

      {/* Cartes des schémas individuels */}
      {schemas.map((schema, index) => (
        <div key={schema.id} className="vm-card" style={{ marginBottom: 'var(--space-lg)' }}>
          <div className="vm-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-md)' }}>
              <div className="nav-icon" style={{
                background: 'var(--primary-600)',
                color: 'white',
                fontSize: '0.8rem'
              }}>
                {index + 1}
              </div>
              <h3 className="vm-title">
                🖼️ {schema.titre || `Schéma fonctionnel #${index + 1}`}
              </h3>
            </div>

            <div style={{ display: 'flex', gap: 'var(--space-sm)' }}>
              <button
                className="btn btn-secondary"
                onClick={() => duplicateSchema(index)}
                title="Dupliquer ce schéma"
                style={{ padding: 'var(--space-sm) var(--space-md)', fontSize: '0.875rem' }}
              >
                📋 Dupliquer
              </button>
              <button
                className="btn btn-danger"
                onClick={() => removeSchema(schema.id)}
                disabled={schemas.length === 1}
                style={{ padding: 'var(--space-sm) var(--space-md)', fontSize: '0.875rem' }}
              >
                🗑️ Supprimer
              </button>
            </div>
          </div>

          <div className="form-grid" style={{ marginBottom: 'var(--space-lg)' }}>
            <div className="form-group">
              <label className="form-label">Titre du schéma *</label>
              <input
                className="form-input"
                value={schema.titre}
                onChange={(e) => updateSchema(schema.id, 'titre', e.target.value)}
                placeholder="Ex: Diagramme de flux des données"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Description du schéma</label>
              <textarea
                className="form-textarea"
                value={schema.description}
                onChange={(e) => updateSchema(schema.id, 'description', e.target.value)}
                placeholder="Décrivez ce que représente ce schéma fonctionnel..."
                style={{ minHeight: '100px' }}
              />
            </div>
          </div>

          <div style={{
            background: 'var(--gray-50)',
            padding: 'var(--space-lg)',
            borderRadius: 'var(--radius-lg)',
            border: '1px dashed var(--gray-300)'
          }}>
            <ImageUploader
              label="🖼️ Image du schéma fonctionnel"
              image={schema.image_data}
              onChange={(base64) => updateSchema(schema.id, 'image_data', base64)}
              onDelete={() => updateSchema(schema.id, 'image_data', '')}
              maxSizeMB={8}
            />
          </div>
        </div>
      ))}

      <button
        className="btn btn-success"
        onClick={addSchema}
        style={{
          width: '100%',
          marginTop: 'var(--space-lg)',
          padding: 'var(--space-lg)',
          fontSize: '1.1rem'
        }}
      >
        ➕ Ajouter un schéma fonctionnel
      </button>
    </div>
  );
};


// ============================================
// COMPOSANT PRINCIPAL APP() - NOUVEAU LAYOUT ICI ⬇️
// ============================================

function App() {
  const etapes = [
    { numero: 1, titre: 'Identification' },
    { numero: 2, titre: 'Description' },
    { numero: 3, titre: 'Acteurs' },
    { numero: 4, titre: 'Briques fonctionnelles' },
    { numero: 5, titre: 'Schémas fonctionnels' },      // ← NOUVELLE ÉTAPE
    { numero: 6, titre: 'Technologies' },              // ← DÉCALÉ DE 5 → 6
    { numero: 7, titre: 'Échanges de données' },       // ← DÉCALÉ DE 6 → 7
    { numero: 8, titre: 'Architecture détaillée' },    // ← DÉCALÉ DE 7 → 8 + IMAGE
    { numero: 9, titre: 'Cycle de vie' },              // ← DÉCALÉ DE 8 → 9
    { numero: 10, titre: 'Infrastructure' },           // ← DÉCALÉ DE 9 → 10
    { numero: 11, titre: 'Dépendances' },              // ← DÉCALÉ DE 10 → 11
    { numero: 12, titre: 'Planification' },            // ← DÉCALÉ DE 11 → 12
    { numero: 13, titre: 'Génération' }                // ← DÉCALÉ DE 12 → 13
  ];



  const [etape, setEtape] = useState(1);
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState(null);
  const [showPreview, setShowPreview] = useState(false); // ← NOUVEL ÉTAT AJOUTÉ

  const [formData, setFormData] = useState({
    titre_projet: '',
    version: '1.0',
    date: new Date().toISOString().split('T')[0],
    chef_projet: '',
    contact_tech: '',
    description_doc: '',
    objet_document: '',
    documents_reference: [{ emetteur: '', document: '', version: '' }],
    glossaire: [{ abreviation: '', signification: '' }],
    acteurs: [{ acteur: '', role: '', droits: '', commentaires: '' }],
    briques_fonctionnelles: [{ brique: '', description: '' }],
    description_fonctionnelle: '',
    choix_technologiques: [],

    // ========== AJOUTS POUR LES SCHÉMAS (NOUVEAUX) ==========
    schema_description: '',
    schemas: [{ id: Date.now(), titre: '', description: '', image_data: '' }],
    schema_architecture_img: '',
    // =========================================================

    echanges_donnees: [{
      type_echange: '',
      source: '',
      destination: '',
      type_donnees: '',
      volumetrie: '',
      frequence: '',
      hno: 'Non'
    }],
    description_architecture: '',
    description_authentification: '',
    description_administrationtechnique: '',
    description_adminfonctionnelle: '',
    description_interapplicative: '',
    segmentation_dr: '',
    deploiement: '',
    migration_reprise: '',
    supervision: '',
    sauvegarde_restauration: '',
    vms: [{
      nom: 'VM-1',
      environnement: 'PROD',
      os: 'Rocky Linux 9',
      role: '',
      cpu: 2,
      ram: 4,
      stockage: 50,
      resilience: 'Aucune'
    }],
    dns_nom: [{ nom_dns: '', machine_associe: '' }],
    dependances_externes: [{ dependance: '', impact: '' }],
    date_installation: '',
    date_ouverture: '',
    niveau_services: '',
    contraintes: ''
  });

  // Auto-save
  useEffect(() => {
    const interval = setInterval(() => {
      localStorage.setItem('dat_autosave', JSON.stringify(formData));
      localStorage.setItem('dat_autosave_timestamp', Date.now());
    }, 30000);
    return () => clearInterval(interval);
  }, [formData]);

  // Restauration
  useEffect(() => {
    const saved = localStorage.getItem('dat_autosave');
    const timestamp = localStorage.getItem('dat_autosave_timestamp');
    if (saved && timestamp) {
      const age = Date.now() - parseInt(timestamp);
      if (age < 24 * 60 * 60 * 1000) {
        if (window.confirm('Un brouillon a été trouvé. Voulez-vous le restaurer ?')) {
          setFormData(JSON.parse(saved));
          showNotification('Brouillon restauré avec succès', 'success');
        }
      }
    }
  }, []);

  const showNotification = (message, type = 'info') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const updateFormData = (key, value) => {
    setFormData(prev => ({ ...prev, [key]: value }));
  };

  const resetForm = () => {
    if (!window.confirm('⚠️ Réinitialiser le formulaire et supprimer le brouillon sauvegardé ?')) {
      return;
    }

    // Réinitialisation avec les valeurs par défaut
    setFormData({
      titre_projet: '',
      version: '1.0',
      date: new Date().toISOString().split('T')[0],
      chef_projet: '',
      contact_tech: '',
      description_doc: '',
      objet_document: '',
      documents_reference: [{ emetteur: '', document: '', version: '' }],
      glossaire: [{ abreviation: '', signification: '' }],
      acteurs: [{ acteur: '', role: '', droits: '', commentaires: '' }],
      briques_fonctionnelles: [{ brique: '', description: '' }],
      description_fonctionnelle: '',
      choix_technologiques: [],
      echanges_donnees: [{
        type_echange: '',
        source: '',
        destination: '',
        type_donnees: '',
        volumetrie: '',
        frequence: '',
        hno: 'Non'
      }],
      description_architecture: '',
      description_authentification: '',
      description_administrationtechnique: '',
      description_adminfonctionnelle: '',
      description_interapplicative: '',
      segmentation_dr: '',
      deploiement: '',
      migration_reprise: '',
      supervision: '',
      sauvegarde_restauration: '',
      vms: [{
        nom: 'VM-1',
        environnement: 'PROD',
        os: 'Rocky Linux 9',
        role: '',
        cpu: 2,
        ram: 4,
        stockage: 50,
        resilience: 'Aucune'
      }],
      dns_nom: [{ nom_dns: '', machine_associe: '' }],
      dependances_externes: [{ dependance: '', impact: '' }],
      date_installation: '',
      date_ouverture: '',
      niveau_services: '',
      contraintes: ''
    });

    localStorage.removeItem('dat_autosave');
    localStorage.removeItem('dat_autosave_timestamp');
    setEtape(1);
    showNotification('✅ Nouveau document créé', 'success');
  };

  const handleExportJSON = () => {
    try {
      const exportData = {
        ...formData,
        export_date: new Date().toISOString(),
        app_version: '2.0'
      };
      const dataStr = JSON.stringify(exportData, null, 2);
      const blob = new Blob([dataStr], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `DAT_${formData.titre_projet || 'brouillon'}_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showNotification('💾 Brouillon exporté avec succès', 'success');
    } catch (error) {
      showNotification('❌ Erreur lors de l\'export', 'error');
    }
  };

  const handleImportJSON = (event) => {
    const file = event.target.files[0];
    if (!file) return;
    if (!file.name.endsWith('.json')) {
      showNotification('❌ Veuillez sélectionner un fichier JSON', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const importedData = JSON.parse(e.target.result);
        if (!importedData.titre_projet && !importedData.version) {
          throw new Error('Format de fichier invalide');
        }
        setFormData({ ...formData, ...importedData });
        setEtape(1);
        showNotification('📂 Brouillon importé avec succès !', 'success');
      } catch (error) {
        showNotification('❌ Fichier JSON invalide ou corrompu', 'error');
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const handleGenerate = async (format) => {
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/generate-${format}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      if (!response.ok) throw new Error(`Erreur ${response.status}`);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `DAT_${formData.titre_projet}.${format}`;
      a.click();
      showNotification(`Document ${format.toUpperCase()} généré avec succès !`, 'success');
    } catch (error) {
      showNotification(`Erreur lors de la génération : ${error.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const renderStep = () => {
    switch (etape) {
      case 1:
        return (
          <div>
            <h2 className="card-title">Identification du projet</h2>
            <div className="form-hint" style={{ marginBottom: 'var(--space-xl)' }}>
              Informations générales sur le projet et le document
            </div>

            <div className="form-group">
              <label className="form-label">Nom du projet *</label>
              <input
                className="form-input"
                value={formData.titre_projet}
                onChange={(e) => updateFormData('titre_projet', e.target.value)}
                placeholder="Ex: Portail de gestion des enquêtes judiciaires"
              />
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Version du document</label>
                <input
                  className="form-input"
                  value={formData.version}
                  onChange={(e) => updateFormData('version', e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Date</label>
                <input
                  className="form-input"
                  type="date"
                  value={formData.date}
                  onChange={(e) => updateFormData('date', e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Chef de projet *</label>
              <input
                className="form-input"
                value={formData.chef_projet}
                onChange={(e) => updateFormData('chef_projet', e.target.value)}
                placeholder="Nom du chef de projet"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Contact technique *</label>
              <input
                className="form-input"
                value={formData.contact_tech}
                onChange={(e) => updateFormData('contact_tech', e.target.value)}
                placeholder="Email ou nom du contact technique"
              />
            </div>
          </div>
        );

      case 2:
        return (
          <div>
            <h2 className="card-title">Description fonctionnelle</h2>
            <div className="form-hint" style={{ marginBottom: 'var(--space-xl)' }}>
              Décrivez l'objectif et le contexte fonctionnel de l'application
            </div>

            <div className="form-group">
              <label className="form-label">Objet du document</label>
              <div className="form-hint">
                Décrivez l'objectif fonctionnel de l'application
              </div>
              <ReactQuill
                theme="snow"
                value={formData.objet_document}
                onChange={(value) => updateFormData('objet_document', value)}
                style={{ minHeight: '200px' }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Documents de référence</label>
              <div className="form-hint">
                Référentiels ayant servi de base à l'élaboration de ce document
              </div>
              <TableauDynamique
                colonnes={[
                  { key: 'emetteur', label: 'Émetteur', placeholder: 'Ex: ANSSI' },
                  { key: 'document', label: 'Document', placeholder: 'Ex: Guide PSSI' },
                  { key: 'version', label: 'Version', placeholder: '1.0' }
                ]}
                data={formData.documents_reference}
                setData={(data) => updateFormData('documents_reference', data)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Glossaire</label>
              <div className="form-hint">
                Sigles et abréviations utilisés dans le document
              </div>
              <TableauDynamique
                colonnes={[
                  { key: 'abreviation', label: 'Abréviation', placeholder: 'Ex: DAT' },
                  { key: 'signification', label: 'Signification', placeholder: 'Ex: Document d\'Architecture Technique' }
                ]}
                data={formData.glossaire}
                setData={(data) => updateFormData('glossaire', data)}
              />
            </div>
          </div>
        );

      case 3:
        return (
          <div>
            <h2 className="card-title">Acteurs et rôles</h2>
            <div className="form-hint" style={{ marginBottom: 'var(--space-xl)' }}>
              Définissez les populations concernées par l'application et leurs droits d'accès
            </div>

            <TableauDynamique
              colonnes={[
                { key: 'acteur', label: 'Acteur', placeholder: 'Ex: Population PN/GN' },
                {
                  key: 'role',
                  label: 'Rôle',
                  type: 'select',
                  options: [
                    'Utilisateur',
                    'Administrateur fonctionnel',
                    'Administrateur technique',
                    'Auditeur',
                    'Autre'
                  ]
                },
                {
                  key: 'droits',
                  label: 'Droits associés',
                  type: 'textarea',
                  placeholder: 'Ex: Recherche, Visualisation des résultats'
                },
                { key: 'commentaires', label: 'Commentaires', placeholder: '' }
              ]}
              data={formData.acteurs}
              setData={(data) => updateFormData('acteurs', data)}
            />
          </div>
        );

      case 4:
        return (
          <div>
            <h2 className="card-title">Briques fonctionnelles</h2>
            <div className="form-hint" style={{ marginBottom: 'var(--space-xl)' }}>
              Décrivez les briques fonctionnelles de l'application
            </div>

            <TableauDynamique
              colonnes={[
                {
                  key: 'brique',
                  label: 'Brique',
                  type: 'select',
                  options: [
                    'Flux d\'ingestion',
                    'Consommation des données',
                    'Gestion des accès et identités',
                    'Traitements et stockage',
                    'Frontend',
                    'Backend / API',
                    'Autre'
                  ]
                },
                {
                  key: 'description',
                  label: 'Description applicative',
                  type: 'textarea',
                  placeholder: 'Décrivez l\'implémentation...'
                }
              ]}
              data={formData.briques_fonctionnelles}
              setData={(data) => updateFormData('briques_fonctionnelles', data)}
            />
          </div>
        );

      case 5:
        return (
          <div>
            <h2 className="card-title">Schémas fonctionnels</h2>
            <div className="form-hint" style={{ marginBottom: 'var(--space-xl)' }}>
              Intégrez vos diagrammes fonctionnels qui illustrent le comportement de l'application (flux de données, cas d'usage, contextes métier)
            </div>

            <SchemaManager
              schemas={formData.schemas}
              setSchemas={(schemas) => updateFormData('schemas', schemas)}
              schemaDescription={formData.schema_description}
              setSchemaDescription={(val) => updateFormData('schema_description', val)}
            />
          </div>
        );



      case 6:
        return (
          <div>
            <h2 className="card-title">Choix technologiques</h2>
            <div className="form-hint" style={{ marginBottom: 'var(--space-xl)' }}>
              Sélectionnez les technologies utilisées. Les éléments hors référentiel RDSI seront marqués comme assujettis à validation.
            </div>

            <div style={{
              display: 'flex',
              gap: 'var(--space-lg)',
              marginBottom: 'var(--space-xl)',
              fontSize: '0.8rem',
              color: 'var(--gray-600)',
              flexWrap: 'wrap'
            }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)' }}>
                <span className="status-indicator status-recommande"></span> Recommandé
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)' }}>
                <span className="status-indicator status-valide"></span> Validé
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)' }}>
                <span className="status-indicator status-fin_support_proche"></span> Fin de support proche
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)' }}>
                <span className="status-indicator status-assujetti"></span> Assujetti
              </span>
            </div>

            <div className="form-group">
              <label className="form-label">Système d'exploitation</label>
              <TechnoSelector
                category="os"
                selected={formData.choix_technologiques.filter(t => t.category === 'os')}
                onChange={(items) => {
                  const others = formData.choix_technologiques.filter(t => t.category !== 'os');
                  updateFormData('choix_technologiques', [...others, ...items]);
                }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Langages de programmation</label>
              <TechnoSelector
                category="langages"
                selected={formData.choix_technologiques.filter(t => t.category === 'langages')}
                onChange={(items) => {
                  const others = formData.choix_technologiques.filter(t => t.category !== 'langages');
                  updateFormData('choix_technologiques', [...others, ...items]);
                }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Framework Frontend</label>
              <TechnoSelector
                category="frameworks_frontend"
                selected={formData.choix_technologiques.filter(t => t.category === 'frameworks_frontend')}
                onChange={(items) => {
                  const others = formData.choix_technologiques.filter(t => t.category !== 'frameworks_frontend');
                  updateFormData('choix_technologiques', [...others, ...items]);
                }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Framework Backend</label>
              <TechnoSelector
                category="frameworks_backend"
                selected={formData.choix_technologiques.filter(t => t.category === 'frameworks_backend')}
                onChange={(items) => {
                  const others = formData.choix_technologiques.filter(t => t.category !== 'frameworks_backend');
                  updateFormData('choix_technologiques', [...others, ...items]);
                }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Base de données</label>
              <TechnoSelector
                category="bases_donnees"
                selected={formData.choix_technologiques.filter(t => t.category === 'bases_donnees')}
                onChange={(items) => {
                  const others = formData.choix_technologiques.filter(t => t.category !== 'bases_donnees');
                  updateFormData('choix_technologiques', [...others, ...items]);
                }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Serveur Web / Reverse Proxy</label>
              <TechnoSelector
                category="serveurs_web"
                selected={formData.choix_technologiques.filter(t => t.category === 'serveurs_web')}
                onChange={(items) => {
                  const others = formData.choix_technologiques.filter(t => t.category !== 'serveurs_web');
                  updateFormData('choix_technologiques', [...others, ...items]);
                }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">SSO / Authentification</label>
              <TechnoSelector
                category="sso_auth"
                selected={formData.choix_technologiques.filter(t => t.category === 'sso_auth')}
                onChange={(items) => {
                  const others = formData.choix_technologiques.filter(t => t.category !== 'sso_auth');
                  updateFormData('choix_technologiques', [...others, ...items]);
                }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Segmentation (Données DR / SIE)</label>
              <select
                className="form-select"
                value={formData.segmentation_dr}
                onChange={(e) => updateFormData('segmentation_dr', e.target.value)}
              >
                <option value="">-- Sélectionner --</option>
                <option value="Non">Non</option>
                <option value="Oui">Oui</option>
              </select>
            </div>
          </div>
        );

      case 7:
        return (
          <div>
            <h2 className="card-title">Échanges de données</h2>
            <div className="form-hint" style={{ marginBottom: 'var(--space-xl)' }}>
              Détaillez les flux de données entrants et sortants avec les volumétries estimées
            </div>

            <TableauDynamique
              colonnes={[
                { key: 'type_echange', label: 'Type d\'échange', placeholder: 'Ex: Récupération rapports' },
                { key: 'source', label: 'Source', placeholder: 'Ex: Serveurs BR' },
                { key: 'destination', label: 'Destination', placeholder: 'Ex: Mon Application' },
                { key: 'type_donnees', label: 'Type de données', placeholder: 'Ex: PDF, JSON' },
                { key: 'volumetrie', label: 'Volumétrie', placeholder: 'Ex: 2 Go/jour' },
                { key: 'frequence', label: 'Fréquence', placeholder: 'Ex: Toutes les 10 min' },
                {
                  key: 'hno',
                  label: 'HNO uniquement',
                  type: 'select',
                  options: ['Oui', 'Non']
                }
              ]}
              data={formData.echanges_donnees}
              setData={(data) => updateFormData('echanges_donnees', data)}
            />
          </div>
        );

      case 8:
        return (
          <div>
            <h2 className="card-title">Architecture détaillée</h2>
            <div className="form-hint" style={{ marginBottom: 'var(--space-xl)' }}>
              Décrivez en détail l'architecture, l'authentification et les échanges
            </div>

            {/* ===== NOUVEAU : UPLOAD D'IMAGE D'ARCHITECTURE ===== */}
            <ImageUploader
              label="📐 Schéma d'architecture technique"
              image={formData.schema_architecture_img}
              onChange={(base64) => updateFormData('schema_architecture_img', base64)}
              onDelete={() => updateFormData('schema_architecture_img', '')}
              maxSizeMB={10}
            />

            {/* ===== SÉPARATEUR VISUEL ===== */}
            <div style={{
              marginTop: 'var(--space-xl)',
              paddingTop: 'var(--space-xl)',
              borderTop: '2px solid var(--gray-200)'
            }}>
              <div className="form-group">
                <label className="form-label">Description de l'architecture</label>
                <div className="form-hint">
                  Décrivez le schéma d'architecture (connexions, flux, etc.)
                </div>
                <ReactQuill
                  theme="snow"
                  value={formData.description_architecture}
                  onChange={(value) => updateFormData('description_architecture', value)}
                  style={{ minHeight: '150px' }}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Description de l'architecture</label>
              <div className="form-hint">
                Décrivez le schéma d'architecture (connexions, flux, etc.)
              </div>
              <ReactQuill
                theme="snow"
                value={formData.description_architecture}
                onChange={(value) => updateFormData('description_architecture', value)}
                style={{ minHeight: '150px' }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Authentification</label>
              <div className="form-hint">
                Comment les utilisateurs s'authentifient-ils ?
              </div>
              <ReactQuill
                theme="snow"
                value={formData.description_authentification}
                onChange={(value) => updateFormData('description_authentification', value)}
                style={{ minHeight: '120px' }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Administration technique</label>
              <ReactQuill
                theme="snow"
                value={formData.description_administrationtechnique}
                onChange={(value) => updateFormData('description_administrationtechnique', value)}
                style={{ minHeight: '120px' }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Administration fonctionnelle</label>
              <ReactQuill
                theme="snow"
                value={formData.description_adminfonctionnelle}
                onChange={(value) => updateFormData('description_adminfonctionnelle', value)}
                style={{ minHeight: '120px' }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Administration inter-applicative</label>
              <ReactQuill
                theme="snow"
                value={formData.description_interapplicative}
                onChange={(value) => updateFormData('description_interapplicative', value)}
                style={{ minHeight: '120px' }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Noms DNS</label>
              <TableauDynamique
                colonnes={[
                  { key: 'nom_dns', label: 'Nom DNS', placeholder: 'Ex: monapp.gendarmerie.fr' },
                  { key: 'machine_associe', label: 'Machine associée', placeholder: 'Ex: VM-Frontend' }
                ]}
                data={formData.dns_nom}
                setData={(data) => updateFormData('dns_nom', data)}
              />
            </div>
          </div>
        );

      case 9:
        return (
          <div>
            <h2 className="card-title">Cycle de vie de l'application</h2>
            <div className="form-hint" style={{ marginBottom: 'var(--space-xl)' }}>
              Décrivez le déploiement, la migration, la supervision et les sauvegardes
            </div>

            <div className="form-group">
              <label className="form-label">Déploiement</label>
              <div className="form-hint">
                Comment l'application est-elle déployée ? (Ansible, GitLab CI, manuel, etc.)
              </div>
              <ReactQuill
                theme="snow"
                value={formData.deploiement}
                onChange={(value) => updateFormData('deploiement', value)}
                style={{ minHeight: '120px' }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Migration / Reprise de données</label>
              <ReactQuill
                theme="snow"
                value={formData.migration_reprise}
                onChange={(value) => updateFormData('migration_reprise', value)}
                style={{ minHeight: '120px' }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Supervision et observabilité</label>
              <ReactQuill
                theme="snow"
                value={formData.supervision}
                onChange={(value) => updateFormData('supervision', value)}
                style={{ minHeight: '120px' }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Sauvegardes et restauration</label>
              <ReactQuill
                theme="snow"
                value={formData.sauvegarde_restauration}
                onChange={(value) => updateFormData('sauvegarde_restauration', value)}
                style={{ minHeight: '120px' }}
              />
            </div>
          </div>
        );

      case 10:
        return (
          <div>
            <h2 className="card-title">Infrastructure - Machines Virtuelles</h2>
            <div className="form-hint" style={{ marginBottom: 'var(--space-xl)' }}>
              Définissez les machines virtuelles nécessaires à votre infrastructure. Utilisez les curseurs pour ajuster les ressources.
            </div>
            <VMBuilder
              vms={formData.vms}
              setVms={(vms) => updateFormData('vms', vms)}
            />
          </div>
        );

      case 11:
        return (
          <div>
            <h2 className="card-title">Dépendances</h2>
            <div className="form-hint" style={{ marginBottom: 'var(--space-xl)' }}>
              Identifiez les dépendances externes et leurs impacts
            </div>

            <div className="form-group">
              <label className="form-label">Dépendances externes</label>
              <div className="form-hint">
                Quels services externes impactent votre application s'ils sont indisponibles ?
              </div>
              <TableauDynamique
                colonnes={[
                  { key: 'dependance', label: 'Dépendance', placeholder: 'Ex: SSO Proxyma' },
                  {
                    key: 'impact',
                    label: 'Impact si indisponible',
                    type: 'textarea',
                    placeholder: 'Ex: Pas de connexion à l\'application'
                  }
                ]}
                data={formData.dependances_externes}
                setData={(data) => updateFormData('dependances_externes', data)}
              />
            </div>
          </div>
        );

      case 12:
        return (
          <div>
            <h2 className="card-title">Planification</h2>
            <div className="form-hint" style={{ marginBottom: 'var(--space-xl)' }}>
              Définissez les dates et contraintes du projet
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Date souhaitée d'installation</label>
                <input
                  type="date"
                  className="form-input"
                  value={formData.date_installation}
                  onChange={(e) => updateFormData('date_installation', e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Date souhaitée d'ouverture du service</label>
                <input
                  type="date"
                  className="form-input"
                  value={formData.date_ouverture}
                  onChange={(e) => updateFormData('date_ouverture', e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Contraintes particulières</label>
              <textarea
                className="form-textarea"
                value={formData.contraintes}
                onChange={(e) => updateFormData('contraintes', e.target.value)}
                placeholder="Ex: Mise en production impérative avant le 01/06/2026..."
              />
            </div>

            <div className="form-group">
              <label className="form-label">Niveau de service demandé</label>
              <select
                className="form-select"
                value={formData.niveau_services}
                onChange={(e) => updateFormData('niveau_services', e.target.value)}
              >
                <option value="">-- Sélectionner --</option>
                <option value="Standard">Standard</option>
                <option value="Renforcé">Renforcé</option>
                <option value="Critique">Critique (24/7)</option>
              </select>
            </div>
          </div>
        );

      case 13:
        return (
          <div>
            <h2 className="card-title">Génération du DAT</h2>

            <div style={{
              background: 'var(--gray-50)',
              padding: 'var(--space-xl)',
              borderRadius: 'var(--radius-lg)',
              marginBottom: 'var(--space-xl)'
            }}>
              <h3 style={{ marginBottom: 'var(--space-md)', fontSize: '1.1rem' }}>Récapitulatif</h3>
              <div style={{ display: 'grid', gap: 'var(--space-sm)', fontSize: '0.9rem' }}>
                <p><strong>Projet :</strong> {formData.titre_projet || 'Non renseigné'}</p>
                <p><strong>Version :</strong> {formData.version}</p>
                <p><strong>Chef de projet :</strong> {formData.chef_projet || 'Non renseigné'}</p>
                <p><strong>Acteurs :</strong> {formData.acteurs.length}</p>
                <p><strong>VMs :</strong> {formData.vms.length}</p>
                <p><strong>Technologies :</strong> {formData.choix_technologiques.length}</p>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 'var(--space-md)', marginBottom: 'var(--space-xl)' }}>
              <button
                onClick={() => handleGenerate('docx')}
                disabled={loading}
                className="btn btn-primary"
                style={{ flex: 1 }}
              >
                📄 Télécharger DOCX
              </button>
              <button
                onClick={() => handleGenerate('odt')}
                disabled={loading}
                className="btn btn-primary"
                style={{ flex: 1 }}
              >
                📄 Télécharger ODT
              </button>
              <button
                onClick={() => handleGenerate('pdf')}
                disabled={loading}
                className="btn btn-primary"
                style={{ flex: 1 }}
              >
                📄 Télécharger PDF
              </button>
            </div>

            <div style={{ paddingTop: 'var(--space-xl)', borderTop: '1px solid var(--gray-200)' }}>
              <h3 style={{ marginBottom: 'var(--space-md)', fontSize: '1.1rem' }}>Gestion des brouillons</h3>

              <div style={{ display: 'flex', gap: 'var(--space-md)' }}>
                <button
                  onClick={handleExportJSON}
                  className="btn btn-secondary"
                  style={{ flex: 1 }}
                >
                  💾 Sauvegarder le brouillon (JSON)
                </button>

                <label
                  className="btn btn-secondary"
                  style={{ flex: 1, cursor: 'pointer', textAlign: 'center' }}
                >
                  📂 Charger un brouillon (JSON)
                  <input
                    type="file"
                    accept=".json"
                    onChange={handleImportJSON}
                    style={{ display: 'none' }}
                  />
                </label>
              </div>

              <p style={{ fontSize: '0.85rem', color: 'var(--gray-600)', marginTop: 'var(--space-md)' }}>
                💡 Sauvegardez vos brouillons pour les reprendre plus tard ou les partager avec d'autres utilisateurs
              </p>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  // ============================================
  // NOUVEAU LAYOUT AVEC PRÉVISUALISATION ⬇️
  // ============================================

  return (
    <div className={`app ${showPreview ? 'with-preview' : ''}`}>
      {/* ===== SIDEBAR NAVIGATION ===== */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="logo">ANFSI DAT</div>
          <div className="logo-subtitle">Document d'Architecture Technique</div>
        </div>

        <nav>
          {etapes.map(e => (
            <div
              key={e.numero}
              className={`nav-item ${etape === e.numero ? 'active' : ''} ${etape > e.numero ? 'completed' : ''}`}
              onClick={() => setEtape(e.numero)}
            >
              <div className="nav-icon">
                {etape > e.numero ? '✓' : e.numero}
              </div>
              <span>{e.titre}</span>
            </div>
          ))}
        </nav>

        {/* Bouton toggle preview dans la sidebar */}
        <div className="sidebar-footer">
          <button
            onClick={() => setShowPreview(!showPreview)}
            className={`btn ${showPreview ? 'btn-primary' : 'btn-secondary'}`}
            style={{ width: '100%' }}
          >
            {showPreview ? '🙈 Masquer aperçu' : '👁️ Aperçu PDF'}
          </button>
        </div>
      </aside>

      {/* ===== CONTENU PRINCIPAL ===== */}
      <main className="main-content">
        <div className="content-header">
          <div>
            <h1 className="page-title">{etapes[etape - 1].titre}</h1>
            <p className="page-subtitle">
              Étape {etape} sur {etapes.length}
            </p>
          </div>

          <div className="header-actions">
            {/* Bouton toggle preview */}
            <button
              className={`btn ${showPreview ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setShowPreview(!showPreview)}
            >
              {showPreview ? '🙈 Masquer' : '👁️ Aperçu'}
            </button>

            <button className="btn btn-secondary" onClick={resetForm}>
              🗂️ Nouveau
            </button>
            <button className="btn btn-secondary" onClick={handleExportJSON}>
              💾 Sauvegarder
            </button>
          </div>
        </div>

        {/* Notifications */}
        {notification && (
          <div className={`notification ${notification.type}`}>
            {notification.message}
          </div>
        )}

        {/* Contenu des étapes */}
        <div className="card">
          {renderStep()}
        </div>

        {/* Navigation */}
        <div className="navigation">
          <button
            className="btn btn-secondary"
            onClick={() => setEtape(Math.max(1, etape - 1))}
            disabled={etape === 1}
          >
            ← Précédent
          </button>

          <button
            className="btn btn-primary"
            onClick={() => setEtape(Math.min(etapes.length, etape + 1))}
            disabled={etape === etapes.length}
          >
            Suivant →
          </button>
        </div>
      </main>

      {/* ===== PANNEAU DE PRÉVISUALISATION ===== */}
      {showPreview && (
        <PreviewPanel
          formData={formData}
          onClose={() => setShowPreview(false)}
        />
      )}

      {/* Loader global */}
      {loading && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'var(--surface-overlay)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          color: 'white'
        }}>
          <div style={{
            width: '50px',
            height: '50px',
            border: '3px solid rgba(255, 255, 255, 0.3)',
            borderTop: '3px solid white',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite'
          }}></div>
          <p style={{ marginTop: 'var(--space-lg)' }}>Génération en cours...</p>
        </div>
      )}

      <style jsx>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

export default App;
