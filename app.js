/**
 * Main Application Logic
 */

document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('jig-canvas');
    const ctx = canvas.getContext('2d');
    const container = document.getElementById('canvas-container');

    // State
    let components = [];
    let drawingObjects = []; // 모든 그리기 객체 (선, 원, 타원, 다각형, 화살표, 텍스트, 자유곡선)
    let selectedObject = null;
    let selectedComponent = null;
    let isDragging = false;
    let dragOffset = { x: 0, y: 0 };
    let scale = 1;
    let pan = { x: 0, y: 0 };
    let panStart = { x: 0, y: 0 };
    let currentTool = 'select'; // select, line, circle, ellipse, rectangle, polygon, arrow, text, freehand, erase, pan
    
    // Drawing states
    let isDrawing = false;
    let drawingStart = null;
    let drawingCurrent = null;
    let freehandPoints = [];
    let polygonSides = 6;
    let polygonRadius = 50;

    // Resize Canvas
    function resizeCanvas() {
        canvas.width = container.clientWidth;
        canvas.height = container.clientHeight;
        draw();
    }
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    // --- Drag & Drop from Sidebar ---
    const sidebarItems = document.querySelectorAll('.component-item');

    sidebarItems.forEach(item => {
        item.addEventListener('dragstart', (e) => {
            e.dataTransfer.setData('type', item.dataset.type);
            e.dataTransfer.effectAllowed = 'copy';
        });
    });

    container.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
    });

    container.addEventListener('drop', (e) => {
        e.preventDefault();
        const type = e.dataTransfer.getData('type');
        if (type && COMPONENT_DEFS[type]) {
            const rect = canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            addComponent(type, x, y);
        }
    });

    function addComponent(type, x, y) {
        const comp = new JigComponent(type, x, y);
        components.push(comp);
        selectComponent(comp);
        draw();
    }

    // --- Canvas Interaction ---
    canvas.addEventListener('mousedown', (e) => {
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;

        if (currentTool === 'select') {
            // Check drawing objects first
            const clickedObj = drawingObjects.slice().reverse().find(obj => obj.contains(mx, my));
            if (clickedObj) {
                selectDrawingObject(clickedObj);
                isDragging = true;
                if (clickedObj.type === 'line' || clickedObj.type === 'arrow') {
                    dragOffset.x = mx - clickedObj.x1;
                    dragOffset.y = my - clickedObj.y1;
                } else {
                    dragOffset.x = mx - (clickedObj.x || clickedObj.cx || 0);
                    dragOffset.y = my - (clickedObj.y || clickedObj.cy || 0);
                }
            } else {
                // Check components
                const clickedComp = components.slice().reverse().find(c => c.contains(mx, my));
                if (clickedComp) {
                    selectComponent(clickedComp);
                    selectDrawingObject(null);
                    isDragging = true;
                    dragOffset.x = mx - clickedComp.x;
                    dragOffset.y = my - clickedComp.y;
                } else {
                    selectComponent(null);
                    selectDrawingObject(null);
                }
            }
        } else if (currentTool === 'erase') {
            // 지우개 모드: 클릭한 객체 삭제
            const clickedObj = drawingObjects.slice().reverse().find(obj => obj.contains(mx, my));
            if (clickedObj) {
                drawingObjects = drawingObjects.filter(o => o !== clickedObj);
                if (selectedObject === clickedObj) {
                    selectDrawingObject(null);
                }
                draw();
                return;
            }
            
            const clickedComp = components.slice().reverse().find(c => c.contains(mx, my));
            if (clickedComp) {
                components = components.filter(comp => comp !== clickedComp);
                if (selectedComponent === clickedComp) {
                    selectComponent(null);
                }
                draw();
            }
        } else if (currentTool === 'pan') {
            isDragging = true;
            panStart = { x: e.clientX - pan.x, y: e.clientY - pan.y };
        } else if (currentTool === 'text') {
            const text = prompt('텍스트를 입력하세요:', 'Text');
            if (text) {
                const textObj = new TextComponent(mx, my, text);
                drawingObjects.push(textObj);
                selectDrawingObject(textObj);
                draw();
            }
        } else if (currentTool === 'freehand') {
            isDrawing = true;
            freehandPoints = [{ x: mx, y: my }];
        } else if (['line', 'circle', 'ellipse', 'rectangle', 'arrow'].includes(currentTool)) {
            isDrawing = true;
            drawingStart = { x: mx, y: my };
            drawingCurrent = { x: mx, y: my };
        } else if (currentTool === 'polygon') {
            const sides = parseInt(prompt('다각형의 변의 개수를 입력하세요 (3-12):', '6')) || 6;
            const radius = parseFloat(prompt('반지름을 입력하세요 (mm):', '50')) || 50;
            const polygon = new PolygonComponent(mx, my, Math.max(3, Math.min(12, sides)), radius);
            drawingObjects.push(polygon);
            selectDrawingObject(polygon);
            draw();
        }
        draw();
    });

    canvas.addEventListener('mousemove', (e) => {
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;

        if (currentTool === 'pan' && isDragging) {
            pan.x = e.clientX - panStart.x;
            pan.y = e.clientY - panStart.y;
            draw();
        } else if (isDragging && selectedComponent) {
            selectedComponent.x = mx - dragOffset.x;
            selectedComponent.y = my - dragOffset.y;
            updatePropertiesPanel();
            draw();
        } else if (isDragging && selectedObject) {
            if (selectedObject.type === 'line' || selectedObject.type === 'arrow') {
                const dx = mx - dragOffset.x - selectedObject.x1;
                const dy = my - dragOffset.y - selectedObject.y1;
                selectedObject.x1 += dx;
                selectedObject.y1 += dy;
                selectedObject.x2 += dx;
                selectedObject.y2 += dy;
            } else if (selectedObject.type === 'circle') {
                selectedObject.cx = mx - dragOffset.x;
                selectedObject.cy = my - dragOffset.y;
            } else if (selectedObject.type === 'ellipse') {
                selectedObject.cx = mx - dragOffset.x;
                selectedObject.cy = my - dragOffset.y;
            } else if (selectedObject.type === 'text') {
                selectedObject.x = mx - dragOffset.x;
                selectedObject.y = my - dragOffset.y;
            } else if (selectedObject.type === 'polygon') {
                selectedObject.cx = mx - dragOffset.x;
                selectedObject.cy = my - dragOffset.y;
            }
            updateDrawingObjectProperties();
            draw();
        } else if (currentTool === 'erase') {
            // 지우개 모드에서 마우스 오버 시 커서 변경
            const hoveredObj = drawingObjects.slice().reverse().find(obj => obj.contains(mx, my));
            const hoveredComp = components.slice().reverse().find(c => c.contains(mx, my));
            if (hoveredObj || hoveredComp) {
                canvas.style.cursor = 'pointer';
            } else {
                canvas.style.cursor = 'not-allowed';
            }
        } else if (isDrawing && drawingStart) {
            drawingCurrent = { x: mx, y: my };
            if (currentTool === 'freehand') {
                freehandPoints.push({ x: mx, y: my });
            }
            draw();
        }
    });

    canvas.addEventListener('mouseup', () => {
        if (isDrawing && drawingStart && drawingCurrent) {
            finishDrawing();
        }
        isDragging = false;
        isDrawing = false;
        drawingStart = null;
        drawingCurrent = null;
        if (currentTool === 'freehand') {
            if (freehandPoints.length > 1) {
                const freehand = new FreehandComponent([...freehandPoints]);
                drawingObjects.push(freehand);
                selectDrawingObject(freehand);
            }
            freehandPoints = [];
        }
        draw();
    });

    function finishDrawing() {
        if (!drawingStart || !drawingCurrent) return;

        switch (currentTool) {
            case 'line':
                const line = new LineComponent(
                    drawingStart.x, drawingStart.y,
                    drawingCurrent.x, drawingCurrent.y
                );
                drawingObjects.push(line);
                selectDrawingObject(line);
                break;
            case 'circle':
                const radius = Math.sqrt(
                    Math.pow(drawingCurrent.x - drawingStart.x, 2) +
                    Math.pow(drawingCurrent.y - drawingStart.y, 2)
                );
                const circle = new CircleComponent(drawingStart.x, drawingStart.y, radius);
                drawingObjects.push(circle);
                selectDrawingObject(circle);
                break;
            case 'ellipse':
                const rx = Math.abs(drawingCurrent.x - drawingStart.x);
                const ry = Math.abs(drawingCurrent.y - drawingStart.y);
                const ellipse = new EllipseComponent(drawingStart.x, drawingStart.y, rx, ry);
                drawingObjects.push(ellipse);
                selectDrawingObject(ellipse);
                break;
            case 'rectangle':
                const rect = new RectangleComponent(
                    (drawingStart.x + drawingCurrent.x) / 2,
                    (drawingStart.y + drawingCurrent.y) / 2,
                    Math.abs(drawingCurrent.x - drawingStart.x),
                    Math.abs(drawingCurrent.y - drawingStart.y)
                );
                drawingObjects.push(rect);
                selectDrawingObject(rect);
                break;
            case 'arrow':
                const arrow = new ArrowComponent(
                    drawingStart.x, drawingStart.y,
                    drawingCurrent.x, drawingCurrent.y
                );
                drawingObjects.push(arrow);
                selectDrawingObject(arrow);
                break;
        }
    }

    function selectDrawingObject(obj) {
        if (selectedObject) selectedObject.selected = false;
        if (selectedComponent) {
            selectedComponent.selected = false;
            selectedComponent = null;
        }
        selectedObject = obj;
        if (obj) {
            obj.selected = true;
            updateDrawingObjectProperties();
        } else {
            hideDrawingObjectProperties();
        }
        draw();
    }

    function updateDrawingObjectProperties() {
        if (!selectedObject) return;
        const propContent = document.querySelector('.properties-content');
        const noSelection = document.querySelector('.no-selection');
        
        noSelection.classList.add('hidden');
        propContent.classList.remove('hidden');
        
        let propsDiv = document.getElementById('drawing-props');
        if (!propsDiv) {
            propsDiv = document.createElement('div');
            propsDiv.id = 'drawing-props';
            propContent.insertBefore(propsDiv, propContent.querySelector('.dynamic-props'));
        }
        
        propsDiv.innerHTML = generateDrawingObjectPropertiesHTML(selectedObject);
        attachDrawingObjectEventListeners(selectedObject);
    }

    function generateDrawingObjectPropertiesHTML(obj) {
        let html = `<div class="prop-group"><label>Type</label><input type="text" value="${obj.name}" readonly></div>`;
        
        switch (obj.type) {
            case 'line':
            case 'arrow':
                html += `
                    <div class="prop-group"><label>Start X</label><input type="number" id="obj-x1" value="${Math.round(obj.x1)}"></div>
                    <div class="prop-group"><label>Start Y</label><input type="number" id="obj-y1" value="${Math.round(obj.y1)}"></div>
                    <div class="prop-group"><label>End X</label><input type="number" id="obj-x2" value="${Math.round(obj.x2)}"></div>
                    <div class="prop-group"><label>End Y</label><input type="number" id="obj-y2" value="${Math.round(obj.y2)}"></div>
                    <div class="prop-group"><label>Color</label><input type="color" id="obj-color" value="${obj.color}"></div>
                    <div class="prop-group"><label>Width</label><input type="number" id="obj-width" value="${obj.strokeWidth}" min="1" max="10"></div>
                `;
                break;
            case 'circle':
                html += `
                    <div class="prop-group"><label>Center X</label><input type="number" id="obj-cx" value="${Math.round(obj.cx)}"></div>
                    <div class="prop-group"><label>Center Y</label><input type="number" id="obj-cy" value="${Math.round(obj.cy)}"></div>
                    <div class="prop-group"><label>Radius</label><input type="number" id="obj-radius" value="${Math.round(obj.radius)}" min="1"></div>
                    <div class="prop-group"><label>Color</label><input type="color" id="obj-color" value="${obj.color}"></div>
                    <div class="prop-group"><label>Fill Color</label><input type="color" id="obj-fill" value="${obj.fillColor || '#000000'}"></div>
                    <div class="prop-group"><label>Width</label><input type="number" id="obj-width" value="${obj.strokeWidth}" min="1" max="10"></div>
                `;
                break;
            case 'ellipse':
                html += `
                    <div class="prop-group"><label>Center X</label><input type="number" id="obj-cx" value="${Math.round(obj.cx)}"></div>
                    <div class="prop-group"><label>Center Y</label><input type="number" id="obj-cy" value="${Math.round(obj.cy)}"></div>
                    <div class="prop-group"><label>Radius X</label><input type="number" id="obj-rx" value="${Math.round(obj.rx)}" min="1"></div>
                    <div class="prop-group"><label>Radius Y</label><input type="number" id="obj-ry" value="${Math.round(obj.ry)}" min="1"></div>
                    <div class="prop-group"><label>Rotation</label><input type="number" id="obj-rotation" value="${obj.rotation}"></div>
                    <div class="prop-group"><label>Color</label><input type="color" id="obj-color" value="${obj.color}"></div>
                `;
                break;
            case 'polygon':
                html += `
                    <div class="prop-group"><label>Center X</label><input type="number" id="obj-cx" value="${Math.round(obj.cx)}"></div>
                    <div class="prop-group"><label>Center Y</label><input type="number" id="obj-cy" value="${Math.round(obj.cy)}"></div>
                    <div class="prop-group"><label>Sides</label><input type="number" id="obj-sides" value="${obj.sides}" min="3" max="12"></div>
                    <div class="prop-group"><label>Radius</label><input type="number" id="obj-radius" value="${Math.round(obj.radius)}" min="1"></div>
                    <div class="prop-group"><label>Rotation</label><input type="number" id="obj-rotation" value="${obj.rotation}"></div>
                    <div class="prop-group"><label>Color</label><input type="color" id="obj-color" value="${obj.color}"></div>
                `;
                break;
            case 'text':
                html += `
                    <div class="prop-group"><label>X</label><input type="number" id="obj-x" value="${Math.round(obj.x)}"></div>
                    <div class="prop-group"><label>Y</label><input type="number" id="obj-y" value="${Math.round(obj.y)}"></div>
                    <div class="prop-group"><label>Text</label><input type="text" id="obj-text" value="${obj.text}"></div>
                    <div class="prop-group"><label>Font Size</label><input type="number" id="obj-fontsize" value="${obj.fontSize}" min="8" max="72"></div>
                    <div class="prop-group"><label>Color</label><input type="color" id="obj-color" value="${obj.color}"></div>
                    <div class="prop-group"><label>Rotation</label><input type="number" id="obj-rotation" value="${obj.rotation}"></div>
                `;
                break;
        }
        
        html += `<div class="prop-actions"><button id="btn-delete-drawing" class="btn-delete">Delete</button></div>`;
        return html;
    }

    function attachDrawingObjectEventListeners(obj) {
        // Delete button
        document.getElementById('btn-delete-drawing').addEventListener('click', () => {
            drawingObjects = drawingObjects.filter(o => o !== obj);
            selectDrawingObject(null);
            draw();
        });

        // Property inputs
        if (obj.type === 'line' || obj.type === 'arrow') {
            document.getElementById('obj-x1').addEventListener('input', (e) => {
                obj.x1 = parseFloat(e.target.value) || 0;
                draw();
            });
            document.getElementById('obj-y1').addEventListener('input', (e) => {
                obj.y1 = parseFloat(e.target.value) || 0;
                draw();
            });
            document.getElementById('obj-x2').addEventListener('input', (e) => {
                obj.x2 = parseFloat(e.target.value) || 0;
                draw();
            });
            document.getElementById('obj-y2').addEventListener('input', (e) => {
                obj.y2 = parseFloat(e.target.value) || 0;
                draw();
            });
            document.getElementById('obj-color').addEventListener('input', (e) => {
                obj.color = e.target.value;
                draw();
            });
            document.getElementById('obj-width').addEventListener('input', (e) => {
                obj.strokeWidth = parseInt(e.target.value) || 1;
                draw();
            });
        } else if (obj.type === 'circle') {
            document.getElementById('obj-cx').addEventListener('input', (e) => {
                obj.cx = parseFloat(e.target.value) || 0;
                draw();
            });
            document.getElementById('obj-cy').addEventListener('input', (e) => {
                obj.cy = parseFloat(e.target.value) || 0;
                draw();
            });
            document.getElementById('obj-radius').addEventListener('input', (e) => {
                obj.radius = Math.max(1, parseFloat(e.target.value) || 1);
                draw();
            });
            document.getElementById('obj-color').addEventListener('input', (e) => {
                obj.color = e.target.value;
                draw();
            });
            document.getElementById('obj-fill').addEventListener('input', (e) => {
                obj.fillColor = e.target.value === '#000000' ? null : e.target.value;
                draw();
            });
            document.getElementById('obj-width').addEventListener('input', (e) => {
                obj.strokeWidth = parseInt(e.target.value) || 1;
                draw();
            });
        } else if (obj.type === 'ellipse') {
            document.getElementById('obj-cx').addEventListener('input', (e) => {
                obj.cx = parseFloat(e.target.value) || 0;
                draw();
            });
            document.getElementById('obj-cy').addEventListener('input', (e) => {
                obj.cy = parseFloat(e.target.value) || 0;
                draw();
            });
            document.getElementById('obj-rx').addEventListener('input', (e) => {
                obj.rx = Math.max(1, parseFloat(e.target.value) || 1);
                draw();
            });
            document.getElementById('obj-ry').addEventListener('input', (e) => {
                obj.ry = Math.max(1, parseFloat(e.target.value) || 1);
                draw();
            });
            document.getElementById('obj-rotation').addEventListener('input', (e) => {
                obj.rotation = parseFloat(e.target.value) || 0;
                draw();
            });
            document.getElementById('obj-color').addEventListener('input', (e) => {
                obj.color = e.target.value;
                draw();
            });
        } else if (obj.type === 'polygon') {
            document.getElementById('obj-cx').addEventListener('input', (e) => {
                obj.cx = parseFloat(e.target.value) || 0;
                draw();
            });
            document.getElementById('obj-cy').addEventListener('input', (e) => {
                obj.cy = parseFloat(e.target.value) || 0;
                draw();
            });
            document.getElementById('obj-sides').addEventListener('input', (e) => {
                obj.sides = Math.max(3, Math.min(12, parseInt(e.target.value) || 6));
                draw();
            });
            document.getElementById('obj-radius').addEventListener('input', (e) => {
                obj.radius = Math.max(1, parseFloat(e.target.value) || 1);
                draw();
            });
            document.getElementById('obj-rotation').addEventListener('input', (e) => {
                obj.rotation = parseFloat(e.target.value) || 0;
                draw();
            });
            document.getElementById('obj-color').addEventListener('input', (e) => {
                obj.color = e.target.value;
                draw();
            });
        } else if (obj.type === 'text') {
            document.getElementById('obj-x').addEventListener('input', (e) => {
                obj.x = parseFloat(e.target.value) || 0;
                draw();
            });
            document.getElementById('obj-y').addEventListener('input', (e) => {
                obj.y = parseFloat(e.target.value) || 0;
                draw();
            });
            document.getElementById('obj-text').addEventListener('input', (e) => {
                obj.text = e.target.value;
                draw();
            });
            document.getElementById('obj-fontsize').addEventListener('input', (e) => {
                obj.fontSize = Math.max(8, Math.min(72, parseInt(e.target.value) || 16));
                draw();
            });
            document.getElementById('obj-color').addEventListener('input', (e) => {
                obj.color = e.target.value;
                draw();
            });
            document.getElementById('obj-rotation').addEventListener('input', (e) => {
                obj.rotation = parseFloat(e.target.value) || 0;
                draw();
            });
        }
    }

    function hideDrawingObjectProperties() {
        const propsDiv = document.getElementById('drawing-props');
        if (propsDiv) propsDiv.remove();
    }

    // --- Rendering ---
    function draw() {
        // Clear background
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Draw grid
        ctx.strokeStyle = '#2d2d2d';
        ctx.lineWidth = 1;
        const gridSize = 50;
        for (let x = 0; x < canvas.width; x += gridSize) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, canvas.height);
            ctx.stroke();
        }
        for (let y = 0; y < canvas.height; y += gridSize) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(canvas.width, y);
            ctx.stroke();
        }

        // Draw drawing objects
        drawingObjects.forEach(obj => obj.draw(ctx));

        // Draw components
        components.forEach(comp => comp.draw(ctx));

        // Draw preview while drawing
        if (isDrawing && drawingStart && drawingCurrent) {
            drawPreview();
        }
    }

    function drawPreview() {
        ctx.save();
        ctx.strokeStyle = '#60a5fa';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        
        switch (currentTool) {
            case 'line':
                ctx.beginPath();
                ctx.moveTo(drawingStart.x, drawingStart.y);
                ctx.lineTo(drawingCurrent.x, drawingCurrent.y);
                ctx.stroke();
                break;
            case 'circle':
                const radius = Math.sqrt(
                    Math.pow(drawingCurrent.x - drawingStart.x, 2) +
                    Math.pow(drawingCurrent.y - drawingStart.y, 2)
                );
                ctx.beginPath();
                ctx.arc(drawingStart.x, drawingStart.y, radius, 0, Math.PI * 2);
                ctx.stroke();
                break;
            case 'ellipse':
                const rx = Math.abs(drawingCurrent.x - drawingStart.x);
                const ry = Math.abs(drawingCurrent.y - drawingStart.y);
                ctx.beginPath();
                ctx.ellipse(drawingStart.x, drawingStart.y, rx, ry, 0, 0, Math.PI * 2);
                ctx.stroke();
                break;
            case 'rectangle':
                ctx.beginPath();
                ctx.rect(
                    Math.min(drawingStart.x, drawingCurrent.x),
                    Math.min(drawingStart.y, drawingCurrent.y),
                    Math.abs(drawingCurrent.x - drawingStart.x),
                    Math.abs(drawingCurrent.y - drawingStart.y)
                );
                ctx.stroke();
                break;
            case 'arrow':
                ctx.beginPath();
                ctx.moveTo(drawingStart.x, drawingStart.y);
                ctx.lineTo(drawingCurrent.x, drawingCurrent.y);
                ctx.stroke();
                const dx = drawingCurrent.x - drawingStart.x;
                const dy = drawingCurrent.y - drawingStart.y;
                const angle = Math.atan2(dy, dx);
                const arrowSize = 15;
                ctx.beginPath();
                ctx.moveTo(drawingCurrent.x, drawingCurrent.y);
                ctx.lineTo(
                    drawingCurrent.x - Math.cos(angle - Math.PI / 6) * arrowSize,
                    drawingCurrent.y - Math.sin(angle - Math.PI / 6) * arrowSize
                );
                ctx.lineTo(
                    drawingCurrent.x - Math.cos(angle + Math.PI / 6) * arrowSize,
                    drawingCurrent.y - Math.sin(angle + Math.PI / 6) * arrowSize
                );
                ctx.closePath();
                ctx.fill();
                break;
            case 'freehand':
                if (freehandPoints.length > 1) {
                    ctx.beginPath();
                    ctx.moveTo(freehandPoints[0].x, freehandPoints[0].y);
                    for (let i = 1; i < freehandPoints.length; i++) {
                        ctx.lineTo(freehandPoints[i].x, freehandPoints[i].y);
                    }
                    ctx.stroke();
                }
                break;
        }
        ctx.restore();
    }

    // --- Properties Panel ---
    const propPanel = document.getElementById('properties-panel');
    const noSelection = propPanel.querySelector('.no-selection');
    const propContent = propPanel.querySelector('.properties-content');

    // Inputs
    const inpType = document.getElementById('prop-type');
    const inpId = document.getElementById('prop-id');
    const inpX = document.getElementById('prop-x');
    const inpY = document.getElementById('prop-y');
    const inpRotation = document.getElementById('prop-rotation');
    const dynamicPropsDiv = document.getElementById('dynamic-props');
    const btnDelete = document.getElementById('btn-delete-comp');

    function selectComponent(comp) {
        // Deselect previous
        if (selectedComponent) selectedComponent.selected = false;

        selectedComponent = comp;

        if (comp) {
            comp.selected = true;
            noSelection.classList.add('hidden');
            propContent.classList.remove('hidden');
            updatePropertiesPanel();
        } else {
            noSelection.classList.remove('hidden');
            propContent.classList.add('hidden');
        }
        draw();
    }

    function updatePropertiesPanel() {
        if (!selectedComponent) return;

        inpType.value = selectedComponent.name;
        inpId.value = selectedComponent.id;
        inpX.value = Math.round(selectedComponent.x);
        inpY.value = Math.round(selectedComponent.y);
        inpRotation.value = selectedComponent.rotation;

        // Render dynamic properties
        dynamicPropsDiv.innerHTML = '';
        const def = COMPONENT_DEFS[selectedComponent.type];

        if (def.props) {
            Object.entries(def.props).forEach(([key, config]) => {
                const wrapper = document.createElement('div');
                wrapper.className = 'prop-group';

                const label = document.createElement('label');
                label.textContent = key.charAt(0).toUpperCase() + key.slice(1).replace('_', ' ');

                let input;
                if (config.type === 'select') {
                    input = document.createElement('select');
                    config.options.forEach(opt => {
                        const option = document.createElement('option');
                        option.value = opt;
                        option.textContent = opt;
                        if (selectedComponent.props[key] === opt) option.selected = true;
                        input.appendChild(option);
                    });
                } else {
                    input = document.createElement('input');
                    input.type = config.type === 'number' ? 'number' : 'text';
                    input.value = selectedComponent.props[key];
                }

                input.addEventListener('change', (e) => {
                    selectedComponent.props[key] = e.target.value;
                    // Trigger redraw if property affects visuals (not implemented fully yet)
                });

                wrapper.appendChild(label);
                wrapper.appendChild(input);
                dynamicPropsDiv.appendChild(wrapper);
            });
        }
    }

    // Property Inputs Event Listeners
    inpX.addEventListener('input', (e) => {
        if (selectedComponent) {
            selectedComponent.x = parseInt(e.target.value) || 0;
            draw();
        }
    });
    inpY.addEventListener('input', (e) => {
        if (selectedComponent) {
            selectedComponent.y = parseInt(e.target.value) || 0;
            draw();
        }
    });
    inpRotation.addEventListener('input', (e) => {
        if (selectedComponent) {
            selectedComponent.rotation = parseInt(e.target.value) || 0;
            draw();
        }
    });

    btnDelete.addEventListener('click', () => {
        if (selectedComponent) {
            components = components.filter(c => c !== selectedComponent);
            selectComponent(null);
            draw();
        }
    });

    // Tool buttons
    document.getElementById('btn-select').addEventListener('click', () => {
        currentTool = 'select';
        updateToolButtons();
        canvas.style.cursor = 'crosshair';
    });

    document.getElementById('btn-line').addEventListener('click', () => {
        currentTool = 'line';
        updateToolButtons();
        canvas.style.cursor = 'crosshair';
    });

    document.getElementById('btn-circle').addEventListener('click', () => {
        currentTool = 'circle';
        updateToolButtons();
        canvas.style.cursor = 'crosshair';
    });

    document.getElementById('btn-ellipse').addEventListener('click', () => {
        currentTool = 'ellipse';
        updateToolButtons();
        canvas.style.cursor = 'crosshair';
    });

    document.getElementById('btn-rectangle').addEventListener('click', () => {
        currentTool = 'rectangle';
        updateToolButtons();
        canvas.style.cursor = 'crosshair';
    });

    document.getElementById('btn-polygon').addEventListener('click', () => {
        currentTool = 'polygon';
        updateToolButtons();
        canvas.style.cursor = 'crosshair';
    });

    document.getElementById('btn-arrow').addEventListener('click', () => {
        currentTool = 'arrow';
        updateToolButtons();
        canvas.style.cursor = 'crosshair';
    });

    document.getElementById('btn-text').addEventListener('click', () => {
        currentTool = 'text';
        updateToolButtons();
        canvas.style.cursor = 'text';
    });

    document.getElementById('btn-freehand').addEventListener('click', () => {
        currentTool = 'freehand';
        updateToolButtons();
        canvas.style.cursor = 'crosshair';
    });

    document.getElementById('btn-erase').addEventListener('click', () => {
        currentTool = 'erase';
        updateToolButtons();
        canvas.style.cursor = 'not-allowed';
    });

    document.getElementById('btn-pan').addEventListener('click', () => {
        currentTool = 'pan';
        updateToolButtons();
        canvas.style.cursor = 'grab';
    });

    function updateToolButtons() {
        document.querySelectorAll('.tool-btn').forEach(btn => btn.classList.remove('active'));
        const toolMap = {
            'select': 'btn-select',
            'line': 'btn-line',
            'circle': 'btn-circle',
            'ellipse': 'btn-ellipse',
            'rectangle': 'btn-rectangle',
            'polygon': 'btn-polygon',
            'arrow': 'btn-arrow',
            'text': 'btn-text',
            'freehand': 'btn-freehand',
            'erase': 'btn-erase',
            'pan': 'btn-pan'
        };
        const btnId = toolMap[currentTool];
        if (btnId) document.getElementById(btnId).classList.add('active');
    }

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
        
        const keyMap = {
            'v': 'select',
            'V': 'select',
            'l': 'line',
            'L': 'line',
            'c': 'circle',
            'C': 'circle',
            'e': 'ellipse',
            'E': 'ellipse',
            'r': 'rectangle',
            'R': 'rectangle',
            'p': 'polygon',
            'P': 'polygon',
            'a': 'arrow',
            'A': 'arrow',
            't': 'text',
            'T': 'text',
            'f': 'freehand',
            'F': 'freehand',
            'x': 'erase',
            'X': 'erase',
            'h': 'pan',
            'H': 'pan'
        };
        
        if (keyMap[e.key]) {
            currentTool = keyMap[e.key];
            updateToolButtons();
            if (currentTool === 'pan') {
                canvas.style.cursor = 'grab';
            } else if (currentTool === 'text') {
                canvas.style.cursor = 'text';
            } else if (currentTool === 'erase') {
                canvas.style.cursor = 'not-allowed';
            } else {
                canvas.style.cursor = 'crosshair';
            }
        }
        
        if (e.key === 'Delete' && (selectedObject || selectedComponent)) {
            if (selectedObject) {
                drawingObjects = drawingObjects.filter(o => o !== selectedObject);
                selectDrawingObject(null);
            } else if (selectedComponent) {
                components = components.filter(c => c !== selectedComponent);
                selectComponent(null);
            }
            draw();
        }
    });

    // --- Toolbar Actions ---
    document.getElementById('btn-clear').addEventListener('click', () => {
        if (confirm('모든 컴포넌트와 그리기 객체를 삭제하시겠습니까?')) {
            components = [];
            drawingObjects = [];
            selectComponent(null);
            selectDrawingObject(null);
            draw();
        }
    });

    document.getElementById('btn-export').addEventListener('click', () => {
        alert('Export feature would generate a JSON or SVG of the current layout.');
        console.log(JSON.stringify(components, null, 2));
    });
});
