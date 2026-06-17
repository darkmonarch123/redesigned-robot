/**
 * Prodesign CAD - Editor Main Controller
 * Orchestrates the CAD editor components
 */

import { EntityManager } from './cad/entities.js';
import { CADRenderer } from './cad/renderer.js';
import { ToolManager } from './cad/tools.js';
import { GridManager } from './cad/grid.js';
import { ExportManager } from './cad/export.js';

(function() {
    'use strict';

    // Editor Application
    class CADEditor {
        constructor() {
            this.canvasEl = document.getElementById('cadCanvas');
            this.projectId = document.getElementById('projectId')?.value;

            this.entityManager = new EntityManager();
            this.renderer = null;
            this.toolManager = null;
            this.gridManager = null;
            this.exportManager = null;

            this.layers = [];
            this.activeLayerId = null;
            this.autoSaveInterval = null;

            this.gridSpacing = 10;
            this.panX = 0;
            this.panY = 0;
            this.zoom = 1;

            this.init();
        }

        async init() {
            if (!this.canvasEl) return;

            this.renderer = new CADRenderer(this.canvasEl, this.entityManager, {
                gridSpacing: this.gridSpacing,
                gridVisible: true
            });

            this.toolManager = new ToolManager(this.entityManager, this.renderer);
            this.gridManager = new GridManager(this.renderer, {
                spacing: this.gridSpacing,
                visible: true,
                snapEnabled: true
            });
            this.exportManager = new ExportManager(this.renderer, this.entityManager);

            this.setupCanvasEvents();
            this.setupToolbarEvents();
            this.setupLayerEvents();
            this.setupPropertiesEvents();
            this.setupModalEvents();
            this.setupKeyboardShortcuts();
            this.setupSnapshotEvents();
            this.loadInitialData();

            window.addEventListener('resize', () => this.handleResize());

            this.renderer.canvas.onZoomChange = (z) => this.updateZoomDisplay(z);
            this.renderer.canvas.onMouseMove = (x, y) => this.updateCursorCoords(x, y);

            this.autoSaveInterval = setInterval(() => this.autoSave(), 30000);

            console.log('CAD Editor initialized');
        }

        async loadInitialData() {
            const layersEl = document.querySelector('#layersList .layer-item');
            if (layersEl) {
                this.activeLayerId = parseInt(layersEl.dataset.layerId);
                this.toolManager.setActiveLayer(this.activeLayerId);
            }

            const layerItems = document.querySelectorAll('#layersList .layer-item');
            this.layers = Array.from(layerItems).map((el, i) => ({
                id: parseInt(el.dataset.layerId),
                name: el.querySelector('.layer-name')?.textContent || `Layer ${i}`,
                visible: !el.querySelector('.visibility-btn')?.classList.contains('hidden'),
                locked: el.querySelector('.lock-btn')?.classList.contains('locked'),
                ordering: i
            }));

            this.renderer.setLayers(this.layers);

            this.renderer.render();
            this.handleResize();

            this.entityManager.saveHistory();
            this.updateUndoRedoButtons();
        }

        setupCanvasEvents() {
            this.canvasEl.addEventListener('mousedown', (e) => {
                const pos = this.renderer.canvas.getMousePos(e);
                const world = this.renderer.canvas.screenToWorld(pos.x, pos.y);
                this.toolManager.handleMouseDown(world.x, world.y, e);
            });

            this.canvasEl.addEventListener('mousemove', (e) => {
                const pos = this.renderer.canvas.getMousePos(e);
                const world = this.renderer.canvas.screenToWorld(pos.x, world.y);
                this.toolManager.handleMouseMove(world.x, world.y, e);
            });

            this.canvasEl.addEventListener('mouseup', (e) => {
                const pos = this.renderer.canvas.getMousePos(e);
                const world = this.renderer.canvas.screenToWorld(pos.x, pos.y);
                this.toolManager.handleMouseUp(world.x, world.y, e);
                this.updateUndoRedoButtons();
            });

            this.canvasEl.addEventListener('dblclick', (e) => {
                const pos = this.renderer.canvas.getMousePos(e);
                const world = this.renderer.canvas.screenToWorld(pos.x, pos.y);
                this.toolManager.handleDoubleClick(world.x, world.y, e);
            });
        }

        setupToolbarEvents() {
            const toolBtns = document.querySelectorAll('.tool-btn');
            toolBtns.forEach(btn => {
                btn.addEventListener('click', () => {
                    const tool = btn.dataset.tool;
                    if (tool) {
                        toolBtns.forEach(b => b.classList.remove('active'));
                        btn.classList.add('active');
                        this.toolManager.setTool(tool);
                    }
                });
            });

            document.getElementById('zoomInBtn')?.addEventListener('click', () => {
                this.renderer.canvas.zoomIn();
            });

            document.getElementById('zoomOutBtn')?.addEventListener('click', () => {
                this.renderer.canvas.zoomOut();
            });

            document.getElementById('zoomFitBtn')?.addEventListener('click', () => {
                this.renderer.canvas.fitAll(this.entityManager.getAll());
            });

            document.getElementById('undoBtn')?.addEventListener('click', () => this.undo());
            document.getElementById('redoBtn')?.addEventListener('click', () => this.redo());

            document.getElementById('gridVisible')?.addEventListener('change', (e) => {
                this.gridManager.setVisible(e.target.checked);
            });

            document.getElementById('snapEnabled')?.addEventListener('change', (e) => {
                this.gridManager.setSnapEnabled(e.target.checked);
            });

            document.getElementById('orthoMode')?.addEventListener('change', (e) => {
                this.orthoMode = e.target.checked;
            });
        }

        setupLayerEvents() {
            document.getElementById('addLayerBtn')?.addEventListener('click', () => {
                this.addLayer();
            });

            document.querySelectorAll('#layersList .layer-item').forEach(item => {
                item.addEventListener('click', (e) => {
                    if (e.target.closest('.layer-btn')) return;

                    document.querySelectorAll('#layersList .layer-item').forEach(i => i.classList.remove('active'));
                    item.classList.add('active');

                    this.activeLayerId = parseInt(item.dataset.layerId);
                    this.toolManager.setActiveLayer(this.activeLayerId);
                });

                const visibilityBtn = item.querySelector('.visibility-btn');
                visibilityBtn?.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const layerId = parseInt(item.dataset.layerId);
                    this.toggleLayerVisibility(layerId);
                    visibilityBtn.classList.toggle('hidden');
                });

                const lockBtn = item.querySelector('.lock-btn');
                lockBtn?.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const layerId = parseInt(item.dataset.layerId);
                    this.toggleLayerLock(layerId);
                    lockBtn.classList.toggle('locked');
                });
            });
        }

        setupPropertiesEvents() {
            const inputs = {
                x: document.getElementById('propX'),
                y: document.getElementById('propY'),
                width: document.getElementById('propWidth'),
                height: document.getElementById('propHeight'),
                radius: document.getElementById('propRadius'),
                lineColor: document.getElementById('propLineColor'),
                lineWeight: document.getElementById('propLineWeight'),
                lineStyle: document.getElementById('propLineStyle'),
                fillColor: document.getElementById('propFillColor'),
                textContent: document.getElementById('propTextContent'),
                fontSize: document.getElementById('propFontSize')
            };

            Object.entries(inputs).forEach(([key, input]) => {
                if (!input) return;

                input.addEventListener('change', () => {
                    const selected = this.entityManager.getSelected();
                    if (selected.length === 1) {
                        this.updateEntityProperty(selected[0].id, key, input.value);
                    }
                });
            });
        }

        updateEntityProperty(id, property, value) {
            const entity = this.entityManager.get(id);
            if (!entity) return;

            const updates = {};
            updates[property] = property === 'lineWeight' || property === 'fontSize' ? parseFloat(value) : value;

            this.entityManager.update(id, updates);
            this.renderer.render();
        }

        setupModalEvents() {
            document.getElementById('exportBtn')?.addEventListener('click', () => {
                this.openModal('exportModal');
            });

            document.getElementById('saveSnapshotBtn')?.addEventListener('click', () => {
                this.openModal('saveSnapshotModal');
            });

            document.getElementById('closeExportModalBtn')?.addEventListener('click', () => {
                this.closeModal('exportModal');
            });

            document.getElementById('closeSaveModalBtn')?.addEventListener('click', () => {
                this.closeModal('saveSnapshotModal');
            });

            document.getElementById('cancelExportBtn')?.addEventListener('click', () => {
                this.closeModal('exportModal');
            });

            document.getElementById('cancelSaveBtn')?.addEventListener('click', () => {
                this.closeModal('saveSnapshotModal');
            });

            document.getElementById('confirmExportBtn')?.addEventListener('click', () => {
                this.exportDrawing();
            });

            document.querySelectorAll('.export-option').forEach(option => {
                option.addEventListener('click', () => {
                    document.querySelectorAll('.export-option').forEach(o => o.classList.remove('selected'));
                    option.classList.add('selected');
                });
            });

            document.getElementById('saveSnapshotForm')?.addEventListener('submit', (e) => {
                e.preventDefault();
                this.saveSnapshot();
            });

            document.querySelectorAll('.modal-overlay').forEach(modal => {
                modal.addEventListener('click', (e) => {
                    if (e.target === modal) {
                        this.closeModal(modal.id);
                    }
                });
            });
        }

        setupKeyboardShortcuts() {
            document.addEventListener('keydown', (e) => {
                if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') {
                    return;
                }

                if (e.ctrlKey || e.metaKey) {
                    switch (e.key.toLowerCase()) {
                        case 'z':
                            e.preventDefault();
                            if (e.shiftKey) {
                                this.redo();
                            } else {
                                this.undo();
                            }
                            break;
                        case 'y':
                            e.preventDefault();
                            this.redo();
                            break;
                        case 's':
                            e.preventDefault();
                            this.saveSnapshot();
                            break;
                    }
                } else {
                    switch (e.key.toLowerCase()) {
                        case 'v':
                            this.setTool('select');
                            break;
                        case 'h':
                            this.setTool('pan');
                            break;
                        case 'l':
                            this.setTool('line');
                            break;
                        case 'r':
                            this.setTool('rectangle');
                            break;
                        case 'c':
                            this.setTool('circle');
                            break;
                        case 'a':
                            this.setTool('arc');
                            break;
                        case 'd':
                            this.setTool('dimension');
                            break;
                        case 't':
                            this.setTool('text');
                            break;
                        case 'p':
                            this.setTool('polyline');
                            break;
                        case 'escape':
                            this.toolManager.setTool('select');
                            break;
                        case 'delete':
                        case 'backspace':
                            this.toolManager.handleKeyDown(e);
                            break;
                    }

                    this.toolManager.handleKeyDown(e);
                }
            });
        }

        setupSnapshotEvents() {
            document.querySelectorAll('.snapshot-load').forEach(btn => {
                btn.addEventListener('click', () => {
                    const snapshotItem = btn.closest('.snapshot-item');
                    const snapshotId = snapshotItem?.dataset.snapshotId;
                    if (snapshotId) {
                        this.loadSnapshot(snapshotId);
                    }
                });
            });
        }

        setTool(tool) {
            const btn = document.querySelector(`[data-tool="${tool}"]`);
            if (btn) {
                document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            }
            this.toolManager.setTool(tool);
        }

        openModal(modalId) {
            const modal = document.getElementById(modalId);
            if (modal) {
                modal.hidden = false;
                modal.classList.add('visible');
                document.body.style.overflow = 'hidden';
            }
        }

        closeModal(modalId) {
            const modal = document.getElementById(modalId);
            if (modal) {
                modal.classList.remove('visible');
                document.body.style.overflow = '';
                setTimeout(() => {
                    modal.hidden = true;
                }, 240);
            }
        }

        undo() {
            if (this.entityManager.undo()) {
                this.renderer.render();
                this.updateUndoRedoButtons();
                this.updateSelectionUI();
            }
        }

        redo() {
            if (this.entityManager.redo()) {
                this.renderer.render();
                this.updateUndoRedoButtons();
                this.updateSelectionUI();
            }
        }

        updateUndoRedoButtons() {
            const undoBtn = document.getElementById('undoBtn');
            const redoBtn = document.getElementById('redoBtn');

            if (undoBtn) undoBtn.disabled = !this.entityManager.canUndo();
            if (redoBtn) redoBtn.disabled = !this.entityManager.canRedo();
        }

        updateSelectionUI() {
            const selected = this.entityManager.getSelected();
            const count = selected.length;

            const selectionCount = document.getElementById('selectionCount');
            if (selectionCount) {
                if (count === 0) {
                    selectionCount.textContent = 'No selection';
                } else if (count === 1) {
                    selectionCount.textContent = `${selected[0].type} selected`;
                    this.showProperties(selected[0]);
                } else {
                    selectionCount.textContent = `${count} selected`;
                }
            }
        }

        showProperties(entity) {
            const empty = document.getElementById('propertiesEmpty');
            const content = document.getElementById('propertiesContent');

            if (empty) empty.hidden = true;
            if (content) content.hidden = false;

            document.getElementById('propType').textContent = entity.type.charAt(0).toUpperCase() + entity.type.slice(1);
            document.getElementById('propId').textContent = entity.id.substring(0, 12) + '...';

            if (entity.x !== undefined) {
                document.getElementById('propX').value = entity.x.toFixed(2);
            }
            if (entity.y !== undefined) {
                document.getElementById('propY').value = entity.y.toFixed(2);
            }
            if (entity.width !== undefined) {
                document.getElementById('propWidth').value = entity.width.toFixed(2);
            }
            if (entity.height !== undefined) {
                document.getElementById('propHeight').value = entity.height.toFixed(2);
            }
            if (entity.radius !== undefined) {
                document.getElementById('propRadius').value = entity.radius.toFixed(2);
            }
            if (entity.lineColor) {
                document.getElementById('propLineColor').value = entity.lineColor;
            }
            if (entity.lineWeight !== undefined) {
                document.getElementById('propLineWeight').value = entity.lineWeight;
            }
            document.getElementById('propLineColor').value = entity.lineColor || '#047857';
        }

        updateZoomDisplay(zoom) {
            this.zoom = zoom;
            const percent = Math.round(zoom * 100);
            const valueEl = document.getElementById('zoomValue');
            if (valueEl) {
                valueEl.textContent = `${percent}%`;
            }
        }

        updateCursorCoords(x, y) {
            const coordsEl = document.getElementById('cursorCoords');
            if (coordsEl) {
                coordsEl.textContent = `X: ${x.toFixed(2)} Y: ${y.toFixed(2)}`;
            }
        }

        handleResize() {
            const container = document.getElementById('canvasContainer');
            if (container && this.canvasEl) {
                const rect = container.getBoundingClientRect();
                this.canvasEl.width = rect.width;
                this.canvasEl.height = rect.height;
                this.renderer?.render();
            }
        }

        toggleLayerVisibility(layerId) {
            const layer = this.layers.find(l => l.id === layerId);
            if (layer) {
                layer.visible = !layer.visible;
                this.renderer.setLayers(this.layers);
            }
        }

        toggleLayerLock(layerId) {
            const layer = this.layers.find(l => l.id === layerId);
            if (layer) {
                layer.locked = !layer.locked;
            }
        }

        addLayer() {
            const newLayer = {
                id: Date.now(),
                name: `Layer ${this.layers.length + 1}`,
                visible: true,
                locked: false,
                ordering: this.layers.length
            };

            this.layers.push(newLayer);
            this.renderer.setLayers(this.layers);

            this.activeLayerId = newLayer.id;
            this.toolManager.setActiveLayer(newLayer.id);

            const list = document.getElementById('layersList');
            if (list) {
                const item = document.createElement('div');
                item.className = 'layer-item active';
                item.dataset.layerId = newLayer.id;
                item.innerHTML = `
                    <div class="layer-color" style="background-color: #047857"></div>
                    <span class="layer-name">${newLayer.name}</span>
                    <div class="layer-controls">
                        <button class="layer-btn visibility-btn" title="Toggle visibility">
                            <svg class="icon-visible" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                                <circle cx="12" cy="12" r="3"/>
                            </svg>
                        </button>
                    </div>
                `;
                list.insertBefore(item, list.firstChild);
            }
        }

        async autoSave() {
            const indicator = document.getElementById('autosaveIndicator');
            if (indicator) indicator.hidden = false;

            try {
                const entityData = this.entityManager.toJSON();
                const viewportData = JSON.stringify(this.renderer.canvas.getState());
                const layerData = JSON.stringify(this.layers);

                await fetch(`/editor/${this.projectId}/autosave`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-Requested-With': 'XMLHttpRequest'
                    },
                    body: JSON.stringify({
                        entityData,
                        layerData,
                        viewportData,
                        autoSave: true
                    })
                });
            } catch (e) {
                console.error('Auto-save failed:', e);
            }

            setTimeout(() => {
                if (indicator) indicator.hidden = true;
            }, 2000);
        }

        async saveSnapshot() {
            const nameInput = document.getElementById('snapshotName');
            const descInput = document.getElementById('snapshotDescription');

            const name = nameInput?.value || `Snapshot ${Date.now()}`;
            const description = descInput?.value || '';

            try {
                const entityData = this.entityManager.toJSON();
                const viewportData = JSON.stringify(this.renderer.canvas.getState());
                const layerData = JSON.stringify(this.layers);

                const response = await fetch(`/editor/${this.projectId}/save`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-Requested-With': 'XMLHttpRequest'
                    },
                    body: JSON.stringify({
                        name,
                        description,
                        entityData,
                        layerData,
                        viewportData,
                        autoSave: false
                    })
                });

                const result = await response.json();

                if (result.id) {
                    this.addSnapshotToList(result);
                    this.closeModal('saveSnapshotModal');
                    document.getElementById('saveSnapshotForm')?.reset();
                }
            } catch (e) {
                console.error('Save failed:', e);
            }
        }

        addSnapshotToList(snapshot) {
            const list = document.getElementById('snapshotsList');
            if (!list) return;

            const item = document.createElement('div');
            item.className = 'snapshot-item';
            item.dataset.snapshotId = snapshot.id;
            item.innerHTML = `
                <div class="snapshot-info">
                    <span class="snapshot-name">${snapshot.name}</span>
                    <span class="snapshot-date">${new Date().toISOString().split('T')[0]}</span>
                </div>
                <button class="snapshot-load" title="Load snapshot">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="1 4 1 10 7 10"/>
                        <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>
                    </svg>
                </button>
            `;

            const badge = list.closest('.snapshots-section')?.querySelector('.badge');
            if (badge) {
                badge.textContent = parseInt(badge.textContent || '0') + 1;
            }

            list.insertBefore(item, list.firstChild);

            item.querySelector('.snapshot-load')?.addEventListener('click', () => {
                this.loadSnapshot(snapshot.id);
            });
        }

        async loadSnapshot(snapshotId) {
            try {
                const response = await fetch(`/editor/${this.projectId}/snapshot/${snapshotId}`);
                const data = await response.json();

                if (data.entityData) {
                    this.entityManager.fromJSON(data.entityData);
                }
                if (data.layerData) {
                    this.layers = JSON.parse(data.layerData);
                    this.renderer.setLayers(this.layers);
                }
                if (data.viewportData) {
                    const viewport = JSON.parse(data.viewportData);
                    this.renderer.canvas.setState(viewport);
                }

                this.renderer.render();
                document.getElementById('statusMessage').textContent = `Loaded: ${data.name || 'Snapshot'}`;
            } catch (e) {
                console.error('Load snapshot failed:', e);
            }
        }

        async exportDrawing() {
            const format = document.querySelector('.export-option.selected')?.dataset.format || 'pdf';
            const paperSize = document.getElementById('exportPaperSize')?.value || 'A4';
            const orientation = document.getElementById('exportOrientation')?.value || 'landscape';
            const includeGrid = document.getElementById('exportGrid')?.checked ?? true;

            const projectName = document.querySelector('.project-title h1')?.textContent || 'Drawing';
            const scale = document.getElementById('selectionCount')?.textContent.includes('1:100') ? '1:100' : 'Scale';

            this.closeModal('exportModal');

            if (format === 'pdf') {
                const blob = await this.exportManager.exportPDF({
                    paperSize,
                    orientation,
                    includeGrid,
                    projectName,
                    scale
                });
                this.exportManager.downloadBlob(blob, `${projectName}.pdf`);
            } else {
                const blob = await this.exportManager.exportPNG({
                    width: 1920,
                    height: 1080,
                    includeGrid,
                    scale: 2
                });
                this.exportManager.downloadBlob(blob, `${projectName}.png`);
            }
        }
    }

    // Initialize editor when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => new CADEditor());
    } else {
        new CADEditor();
    }

})();
