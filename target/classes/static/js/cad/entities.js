/**
 * Prodesign CAD - Entities Module
 * Entity creation, serialization, and manipulation
 */

export class EntityManager {
    constructor() {
        this.entities = new Map();
        this.selectedIds = new Set();
        this.history = [];
        this.historyIndex = -1;
        this.maxHistory = 50;
    }

    generateId() {
        return 'entity_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
    }

    // Create entities
    createLine(x1, y1, x2, y2, options = {}) {
        return {
            id: options.id || this.generateId(),
            type: 'line',
            layerId: options.layerId,
            x1, y1, x2, y2,
            lineColor: options.lineColor || '#047857',
            lineWeight: options.lineWeight || 0.35,
            lineStyle: options.lineStyle || 'solid'
        };
    }

    createRectangle(x, y, width, height, options = {}) {
        return {
            id: options.id || this.generateId(),
            type: 'rectangle',
            layerId: options.layerId,
            x, y, width, height,
            lineColor: options.lineColor || '#047857',
            lineWeight: options.lineWeight || 0.35,
            lineStyle: options.lineStyle || 'solid',
            fillColor: options.fillColor,
            transparency: options.transparency || 0,
            rotation: options.rotation || 0
        };
    }

    createCircle(centerX, centerY, radius, options = {}) {
        return {
            id: options.id || this.generateId(),
            type: 'circle',
            layerId: options.layerId,
            centerX, centerY, radius,
            lineColor: options.lineColor || '#047857',
            lineWeight: options.lineWeight || 0.35,
            lineStyle: options.lineStyle || 'solid',
            fillColor: options.fillColor,
            transparency: options.transparency || 0
        };
    }

    createArc(centerX, centerY, radius, startAngle, endAngle, options = {}) {
        return {
            id: options.id || this.generateId(),
            type: 'arc',
            layerId: options.layerId,
            centerX, centerY, radius,
            startAngle: startAngle * (Math.PI / 180),
            endAngle: endAngle * (Math.PI / 180),
            lineColor: options.lineColor || '#047857',
            lineWeight: options.lineWeight || 0.35,
            lineStyle: options.lineStyle || 'solid'
        };
    }

    createPolyline(points, options = {}) {
        return {
            id: options.id || this.generateId(),
            type: 'polyline',
            layerId: options.layerId,
            points: points.map(p => [...p]),
            closed: options.closed || false,
            lineColor: options.lineColor || '#047857',
            lineWeight: options.lineWeight || 0.35,
            lineStyle: options.lineStyle || 'solid'
        };
    }

    createText(x, y, content, options = {}) {
        return {
            id: options.id || this.generateId(),
            type: 'text',
            layerId: options.layerId,
            x, y, content: content || '',
            fontFamily: options.fontFamily || 'Inter',
            fontSize: options.fontSize || 12,
            textColor: options.textColor || '#1A1A2E',
            rotation: options.rotation || 0,
            bold: options.bold || false,
            italic: options.italic || false
        };
    }

    createDimension(x1, y1, x2, y2, dimensionType, options = {}) {
        const distance = Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
        return {
            id: options.id || this.generateId(),
            type: 'dimension',
            layerId: options.layerId,
            x1, y1, x2, y2,
            dimensionType: dimensionType || 'linear',
            value: distance.toFixed(2),
            textOffset: options.textOffset || 15,
            lineColor: options.lineColor || '#10b981',
            lineWeight: options.lineWeight || 0.25,
            textColor: options.textColor || '#1A1A2E',
            textSize: options.textSize || 10
        };
    }

    createHatch(boundary, options = {}) {
        return {
            id: options.id || this.generateId(),
            type: 'hatch',
            layerId: options.layerId,
            boundary: boundary.map(p => [...p]),
            patternType: options.patternType || 'solid',
            patternScale: options.patternScale || 1,
            patternAngle: options.patternAngle || 0,
            fillColor: options.fillColor || '#CCCCCC',
            transparency: options.transparency || 0.5
        };
    }

    // Entity management
    add(entity, saveHistory = true) {
        this.entities.set(entity.id, entity);
        if (saveHistory) this.saveHistory();
        return entity;
    }

    get(id) {
        return this.entities.get(id);
    }

    update(id, props, saveHistory = true) {
        const entity = this.entities.get(id);
        if (!entity) return null;

        const updated = { ...entity, ...props };
        this.entities.set(id, updated);
        if (saveHistory) this.saveHistory();
        return updated;
    }

    delete(id, saveHistory = true) {
        const entity = this.entities.get(id);
        this.entities.delete(id);
        this.selectedIds.delete(id);
        if (saveHistory) this.saveHistory();
        return entity;
    }

    // Selection
    select(id) {
        this.selectedIds.add(id);
    }

    deselect(id) {
        this.selectedIds.delete(id);
    }

    selectAll() {
        this.entities.forEach((_, id) => this.selectedIds.add(id));
    }

    clearSelection() {
        this.selectedIds.clear();
    }

    isSelected(id) {
        return this.selectedIds.has(id);
    }

    getSelected() {
        return Array.from(this.selectedIds).map(id => this.entities.get(id)).filter(Boolean);
    }

    // Get by layer
    getByLayer(layerId) {
        return Array.from(this.entities.values()).filter(e => e.layerId === layerId);
    }

    // Get all
    getAll() {
        return Array.from(this.entities.values());
    }

    // History (Undo/Redo)
    saveHistory() {
        const state = JSON.stringify({
            entities: Array.from(this.entities.entries()),
            selected: Array.from(this.selectedIds)
        });

        if (this.historyIndex < this.history.length - 1) {
            this.history = this.history.slice(0, this.historyIndex + 1);
        }

        this.history.push(state);

        if (this.history.length > this.maxHistory) {
            this.history.shift();
        }

        this.historyIndex = this.history.length - 1;
    }

    undo() {
        if (this.historyIndex <= 0) return false;

        this.historyIndex--;
        this.loadState(this.history[this.historyIndex]);
        return true;
    }

    redo() {
        if (this.historyIndex >= this.history.length - 1) return false;

        this.historyIndex++;
        this.loadState(this.history[this.historyIndex]);
        return true;
    }

    loadState(state) {
        const parsed = JSON.parse(state);
        this.entities = new Map(parsed.entities);
        this.selectedIds = new Set(parsed.selected);
    }

    canUndo() {
        return this.historyIndex > 0;
    }

    canRedo() {
        return this.historyIndex < this.history.length - 1;
    }

    // Serialization
    toJSON() {
        return JSON.stringify({
            entities: this.getAll()
        });
    }

    fromJSON(json) {
        try {
            const data = JSON.parse(json);
            this.entities.clear();
            this.selectedIds.clear();

            if (data.entities) {
                data.entities.forEach(entity => {
                    this.entities.set(entity.id, entity);
                });
            }

            return true;
        } catch (e) {
            console.error('Failed to parse entities:', e);
            return false;
        }
    }
}
