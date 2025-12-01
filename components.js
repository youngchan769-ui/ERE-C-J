/**
 * Component Definitions for Welding Jig Configurator
 * Defines the visual properties and default data for each component type.
 */

const COMPONENT_DEFS = {
    base_plate: {
        name: "Base Plate",
        width: 200,
        height: 200,
        color: "#2d2d2d",
        stroke: "#4b5563",
        type: "base",
        zIndex: 0
    },
    rest_block: {
        name: "Rest Block",
        width: 40,
        height: 40,
        color: "#4b5563",
        stroke: "#9ca3af",
        type: "unit",
        zIndex: 10
    },
    clamp_toggle: {
        name: "Toggle Clamp",
        width: 60,
        height: 80,
        color: "#3b82f6", // Blue accent
        stroke: "#2563eb",
        type: "mechanism",
        zIndex: 20,
        props: {
            state: { type: 'select', options: ['Open', 'Closed'], value: 'Closed' },
            model: { type: 'text', value: 'TC-200' }
        }
    },
    clamp_swing: {
        name: "Swing Clamp",
        width: 50,
        height: 50,
        color: "#8b5cf6", // Purple accent
        stroke: "#7c3aed",
        type: "mechanism",
        zIndex: 20,
        imageSrc: "swing_clamp.png",
        props: {
            angle: { type: 'number', value: 90 },
            arm_length: { type: 'number', value: 40 }
        }
    },
    clamp_power: {
        name: "Power Clamp",
        width: 60,
        height: 90,
        color: "#1d4ed8", // Dark Blue
        stroke: "#1e40af",
        type: "mechanism",
        zIndex: 20,
        props: {
            model: { type: 'text', value: 'PC-100' },
            pressure: { type: 'number', value: 150 }
        }
    },
    clamp_l: {
        name: "L-Clamp",
        width: 55,
        height: 70,
        color: "#4338ca", // Indigo
        stroke: "#3730a3",
        type: "mechanism",
        zIndex: 20,
        props: {
            arm_length: { type: 'number', value: 60 },
            reach: { type: 'number', value: 30 }
        }
    },
    clamp_pin: {
        name: "Pin Clamp",
        width: 40,
        height: 40,
        color: "#0f766e", // Teal
        stroke: "#0d9488",
        type: "mechanism",
        zIndex: 20,
        props: {
            diameter: { type: 'number', value: 20 }
        }
    },
    pin_round: {
        name: "Round Pin",
        width: 20,
        height: 20,
        color: "#ef4444", // Red accent
        stroke: "#dc2626",
        type: "locator",
        shape: "circle",
        zIndex: 15,
        props: {
            diameter: { type: 'number', value: 16 }
        }
    },
    pin_diamond: {
        name: "Diamond Pin",
        width: 20,
        height: 20,
        color: "#f59e0b", // Amber accent
        stroke: "#d97706",
        type: "locator",
        shape: "diamond",
        zIndex: 15,
        props: {
            diameter: { type: 'number', value: 16 }
        }
    },
    shim_pack: {
        name: "Shim Pack",
        width: 40,
        height: 10,
        color: "#10b981", // Green
        stroke: "#059669",
        type: "adjustment",
        zIndex: 5,
        props: {
            thickness: { type: 'number', value: 1.0 }
        }
    },
    wedge_unit: {
        name: "Wedge Unit",
        width: 40,
        height: 30,
        color: "#ec4899", // Pink
        stroke: "#db2777",
        type: "adjustment",
        zIndex: 5,
        props: {
            angle: { type: 'number', value: 5 }
        }
    }
};

class JigComponent {
    constructor(type, x, y) {
        const def = COMPONENT_DEFS[type];
        this.id = Date.now().toString(36) + Math.random().toString(36).substr(2);
        this.type = type;
        this.name = def.name;
        this.x = x;
        this.y = y;
        this.width = def.width;
        this.height = def.height;
        this.rotation = 0;
        this.selected = false;

        // Deep copy properties
        this.props = {};
        if (def.props) {
            Object.entries(def.props).forEach(([key, config]) => {
                this.props[key] = config.value;
            });
        }

        // Load image if defined
        if (def.imageSrc) {
            this.image = new Image();
            this.image.src = def.imageSrc;
            this.imageLoaded = false;
            this.image.onload = () => {
                this.imageLoaded = true;
            };
        }
    }

    draw(ctx) {
        const def = COMPONENT_DEFS[this.type];

        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate((this.rotation * Math.PI) / 180);

        // Selection highlight
        if (this.selected) {
            ctx.shadowColor = "#3b82f6";
            ctx.shadowBlur = 10;
            ctx.strokeStyle = "#60a5fa";
            ctx.lineWidth = 2;
        } else {
            ctx.strokeStyle = def.stroke;
            ctx.lineWidth = 1;
        }

        ctx.fillStyle = def.color;

        // Draw Image if available and loaded
        if (this.image && this.imageLoaded) {
            ctx.drawImage(this.image, -this.width / 2, -this.height / 2, this.width, this.height);
            // Optional: Draw border if selected to make it clear
            if (this.selected) {
                ctx.strokeRect(-this.width / 2, -this.height / 2, this.width, this.height);
            }
        } else {
            // Fallback to shape drawing
            // Draw shape based on type
            if (def.shape === 'circle') {
                ctx.beginPath();
                ctx.arc(0, 0, this.width / 2, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();

                // Crosshair for pin center
                ctx.beginPath();
                ctx.moveTo(-this.width / 4, 0);
                ctx.lineTo(this.width / 4, 0);
                ctx.moveTo(0, -this.width / 4);
                ctx.lineTo(0, this.width / 4);
                ctx.strokeStyle = "rgba(255,255,255,0.5)";
                ctx.stroke();

            } else if (def.shape === 'diamond') {
                ctx.beginPath();
                ctx.moveTo(0, -this.height / 2);
                ctx.lineTo(this.width / 2, 0);
                ctx.lineTo(0, this.height / 2);
                ctx.lineTo(-this.width / 2, 0);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            } else {
                // Default Rectangle
                ctx.beginPath();
                ctx.rect(-this.width / 2, -this.height / 2, this.width, this.height);
                ctx.fill();
                ctx.stroke();

                // Direction indicator (simple arrow)
                if (this.type.includes('clamp')) {
                    ctx.fillStyle = "rgba(255,255,255,0.3)";
                    ctx.beginPath();
                    ctx.moveTo(-5, 0);
                    ctx.lineTo(5, 0);
                    ctx.lineTo(0, -10);
                    ctx.fill();
                }
            }
        }

        // Draw Label
        ctx.fillStyle = "#fff";
        ctx.font = "10px Inter";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        // ctx.fillText(this.name, 0, this.height/2 + 12); // Label below

        ctx.restore();
    }

    contains(mx, my) {
        // Simple bounding box hit testing (ignoring rotation for simplicity in this prototype)
        // For better accuracy with rotation, we'd need to transform the point into local space.
        return (
            mx >= this.x - this.width / 2 &&
            mx <= this.x + this.width / 2 &&
            my >= this.y - this.height / 2 &&
            my <= this.y + this.height / 2
        );
    }
}

// Line Component Class
class LineComponent {
    constructor(x1, y1, x2, y2) {
        this.id = Date.now().toString(36) + Math.random().toString(36).substr(2);
        this.type = 'line';
        this.name = 'Line';
        this.x1 = x1;
        this.y1 = y1;
        this.x2 = x2;
        this.y2 = y2;
        this.selected = false;
        this.color = '#60a5fa';
        this.strokeWidth = 2;
        this.lineStyle = 'solid';
        this.zIndex = 5;
    }

    draw(ctx) {
        ctx.save();
        ctx.strokeStyle = this.selected ? '#3b82f6' : this.color;
        ctx.lineWidth = this.selected ? this.strokeWidth + 2 : this.strokeWidth;
        if (this.lineStyle === 'dashed') ctx.setLineDash([5, 5]);
        else if (this.lineStyle === 'dotted') ctx.setLineDash([2, 2]);
        else ctx.setLineDash([]);
        
        ctx.beginPath();
        ctx.moveTo(this.x1, this.y1);
        ctx.lineTo(this.x2, this.y2);
        ctx.stroke();
        
        if (this.selected) {
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.arc(this.x1, this.y1, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(this.x2, this.y2, 4, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    contains(mx, my) {
        const threshold = 5;
        const dx = this.x2 - this.x1;
        const dy = this.y2 - this.y1;
        const length = Math.sqrt(dx * dx + dy * dy);
        if (length === 0) return false;
        const t = Math.max(0, Math.min(1, ((mx - this.x1) * dx + (my - this.y1) * dy) / (length * length)));
        const projX = this.x1 + t * dx;
        const projY = this.y1 + t * dy;
        const dist = Math.sqrt((mx - projX) * (mx - projX) + (my - projY) * (my - projY));
        return dist <= threshold;
    }
}

// Circle Component Class
class CircleComponent {
    constructor(cx, cy, radius) {
        this.id = Date.now().toString(36) + Math.random().toString(36).substr(2);
        this.type = 'circle';
        this.name = 'Circle';
        this.cx = cx;
        this.cy = cy;
        this.radius = radius;
        this.selected = false;
        this.color = '#60a5fa';
        this.strokeWidth = 2;
        this.fillColor = null;
        this.lineStyle = 'solid';
        this.zIndex = 5;
    }

    draw(ctx) {
        ctx.save();
        ctx.strokeStyle = this.selected ? '#3b82f6' : this.color;
        ctx.lineWidth = this.selected ? this.strokeWidth + 2 : this.strokeWidth;
        if (this.lineStyle === 'dashed') ctx.setLineDash([5, 5]);
        else if (this.lineStyle === 'dotted') ctx.setLineDash([2, 2]);
        else ctx.setLineDash([]);
        
        ctx.beginPath();
        ctx.arc(this.cx, this.cy, this.radius, 0, Math.PI * 2);
        if (this.fillColor) {
            ctx.fillStyle = this.fillColor;
            ctx.fill();
        }
        ctx.stroke();
        
        if (this.selected) {
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.arc(this.cx, this.cy, 3, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    contains(mx, my) {
        const dx = mx - this.cx;
        const dy = my - this.cy;
        const dist = Math.sqrt(dx * dx + dy * dy);
        return Math.abs(dist - this.radius) <= 5;
    }
}

// Ellipse Component Class
class EllipseComponent {
    constructor(cx, cy, rx, ry) {
        this.id = Date.now().toString(36) + Math.random().toString(36).substr(2);
        this.type = 'ellipse';
        this.name = 'Ellipse';
        this.cx = cx;
        this.cy = cy;
        this.rx = rx;
        this.ry = ry;
        this.selected = false;
        this.color = '#60a5fa';
        this.strokeWidth = 2;
        this.fillColor = null;
        this.rotation = 0;
        this.zIndex = 5;
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.cx, this.cy);
        ctx.rotate((this.rotation * Math.PI) / 180);
        ctx.strokeStyle = this.selected ? '#3b82f6' : this.color;
        ctx.lineWidth = this.selected ? this.strokeWidth + 2 : this.strokeWidth;
        
        ctx.beginPath();
        ctx.ellipse(0, 0, this.rx, this.ry, 0, 0, Math.PI * 2);
        if (this.fillColor) {
            ctx.fillStyle = this.fillColor;
            ctx.fill();
        }
        ctx.stroke();
        
        if (this.selected) {
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.arc(0, 0, 3, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    contains(mx, my) {
        const dx = mx - this.cx;
        const dy = my - this.cy;
        const angle = -this.rotation * Math.PI / 180;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const localX = dx * cos - dy * sin;
        const localY = dx * sin + dy * cos;
        const normalizedX = localX / this.rx;
        const normalizedY = localY / this.ry;
        return (normalizedX * normalizedX + normalizedY * normalizedY) <= 1.1;
    }
}

// Rectangle Component Class
class RectangleComponent {
    constructor(x, y, width, height) {
        this.id = Date.now().toString(36) + Math.random().toString(36).substr(2);
        this.type = 'rectangle';
        this.name = 'Rectangle';
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.selected = false;
        this.color = '#60a5fa';
        this.strokeWidth = 2;
        this.fillColor = null;
        this.rotation = 0;
        this.zIndex = 5;
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate((this.rotation * Math.PI) / 180);
        ctx.strokeStyle = this.selected ? '#3b82f6' : this.color;
        ctx.lineWidth = this.selected ? this.strokeWidth + 2 : this.strokeWidth;
        
        ctx.beginPath();
        ctx.rect(-this.width / 2, -this.height / 2, this.width, this.height);
        if (this.fillColor) {
            ctx.fillStyle = this.fillColor;
            ctx.fill();
        }
        ctx.stroke();
        
        if (this.selected) {
            ctx.fillStyle = this.color;
            const corners = [
                [-this.width / 2, -this.height / 2],
                [this.width / 2, -this.height / 2],
                [this.width / 2, this.height / 2],
                [-this.width / 2, this.height / 2]
            ];
            corners.forEach(([x, y]) => {
                ctx.beginPath();
                ctx.arc(x, y, 3, 0, Math.PI * 2);
                ctx.fill();
            });
        }
        ctx.restore();
    }

    contains(mx, my) {
        const dx = mx - this.x;
        const dy = my - this.y;
        const angle = -this.rotation * Math.PI / 180;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const localX = dx * cos - dy * sin;
        const localY = dx * sin + dy * cos;
        return (
            localX >= -this.width / 2 - 5 &&
            localX <= this.width / 2 + 5 &&
            localY >= -this.height / 2 - 5 &&
            localY <= this.height / 2 + 5
        );
    }
}

// Polygon Component Class
class PolygonComponent {
    constructor(centerX, centerY, sides, radius) {
        this.id = Date.now().toString(36) + Math.random().toString(36).substr(2);
        this.type = 'polygon';
        this.name = 'Polygon';
        this.cx = centerX;
        this.cy = centerY;
        this.sides = sides || 6;
        this.radius = radius || 50;
        this.selected = false;
        this.color = '#60a5fa';
        this.strokeWidth = 2;
        this.fillColor = null;
        this.rotation = 0;
        this.zIndex = 5;
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.cx, this.cy);
        ctx.rotate((this.rotation * Math.PI) / 180);
        ctx.strokeStyle = this.selected ? '#3b82f6' : this.color;
        ctx.lineWidth = this.selected ? this.strokeWidth + 2 : this.strokeWidth;
        
        ctx.beginPath();
        for (let i = 0; i < this.sides; i++) {
            const angle = (i * 2 * Math.PI) / this.sides - Math.PI / 2;
            const x = Math.cos(angle) * this.radius;
            const y = Math.sin(angle) * this.radius;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.closePath();
        
        if (this.fillColor) {
            ctx.fillStyle = this.fillColor;
            ctx.fill();
        }
        ctx.stroke();
        
        if (this.selected) {
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.arc(0, 0, 3, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    contains(mx, my) {
        const dx = mx - this.cx;
        const dy = my - this.cy;
        const dist = Math.sqrt(dx * dx + dy * dy);
        return dist <= this.radius + 5;
    }
}

// Arrow Component Class
class ArrowComponent {
    constructor(x1, y1, x2, y2) {
        this.id = Date.now().toString(36) + Math.random().toString(36).substr(2);
        this.type = 'arrow';
        this.name = 'Arrow';
        this.x1 = x1;
        this.y1 = y1;
        this.x2 = x2;
        this.y2 = y2;
        this.selected = false;
        this.color = '#60a5fa';
        this.strokeWidth = 2;
        this.arrowSize = 15;
        this.zIndex = 5;
    }

    draw(ctx) {
        ctx.save();
        ctx.strokeStyle = this.selected ? '#3b82f6' : this.color;
        ctx.fillStyle = this.selected ? '#3b82f6' : this.color;
        ctx.lineWidth = this.selected ? this.strokeWidth + 2 : this.strokeWidth;
        
        const dx = this.x2 - this.x1;
        const dy = this.y2 - this.y1;
        const angle = Math.atan2(dy, dx);
        const length = Math.sqrt(dx * dx + dy * dy);
        
        // Draw line
        ctx.beginPath();
        ctx.moveTo(this.x1, this.y1);
        ctx.lineTo(this.x2 - Math.cos(angle) * this.arrowSize, this.y2 - Math.sin(angle) * this.arrowSize);
        ctx.stroke();
        
        // Draw arrowhead
        ctx.beginPath();
        ctx.moveTo(this.x2, this.y2);
        ctx.lineTo(
            this.x2 - Math.cos(angle - Math.PI / 6) * this.arrowSize,
            this.y2 - Math.sin(angle - Math.PI / 6) * this.arrowSize
        );
        ctx.lineTo(
            this.x2 - Math.cos(angle + Math.PI / 6) * this.arrowSize,
            this.y2 - Math.sin(angle + Math.PI / 6) * this.arrowSize
        );
        ctx.closePath();
        ctx.fill();
        
        if (this.selected) {
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.arc(this.x1, this.y1, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(this.x2, this.y2, 4, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    contains(mx, my) {
        const threshold = 5;
        const dx = this.x2 - this.x1;
        const dy = this.y2 - this.y1;
        const length = Math.sqrt(dx * dx + dy * dy);
        if (length === 0) return false;
        const t = Math.max(0, Math.min(1, ((mx - this.x1) * dx + (my - this.y1) * dy) / (length * length)));
        const projX = this.x1 + t * dx;
        const projY = this.y1 + t * dy;
        const dist = Math.sqrt((mx - projX) * (mx - projX) + (my - projY) * (my - projY));
        return dist <= threshold;
    }
}

// Text Component Class
class TextComponent {
    constructor(x, y, text) {
        this.id = Date.now().toString(36) + Math.random().toString(36).substr(2);
        this.type = 'text';
        this.name = 'Text';
        this.x = x;
        this.y = y;
        this.text = text || 'Text';
        this.selected = false;
        this.color = '#e5e7eb';
        this.fontSize = 16;
        this.fontFamily = 'Inter, sans-serif';
        this.fontWeight = 'normal';
        this.textAlign = 'left';
        this.rotation = 0;
        this.zIndex = 10;
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate((this.rotation * Math.PI) / 180);
        
        ctx.fillStyle = this.color;
        ctx.font = `${this.fontWeight} ${this.fontSize}px ${this.fontFamily}`;
        ctx.textAlign = this.textAlign;
        ctx.textBaseline = 'middle';
        
        if (this.selected) {
            ctx.strokeStyle = '#3b82f6';
            ctx.lineWidth = 2;
            const metrics = ctx.measureText(this.text);
            const width = metrics.width;
            const height = this.fontSize;
            ctx.strokeRect(-width / 2, -height / 2, width, height);
        }
        
        ctx.fillText(this.text, 0, 0);
        ctx.restore();
    }

    contains(mx, my) {
        const dx = mx - this.x;
        const dy = my - this.y;
        const angle = -this.rotation * Math.PI / 180;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const localX = dx * cos - dy * sin;
        const localY = dx * sin + dy * cos;
        // 간단한 바운딩 박스 체크
        const metrics = document.createElement('canvas').getContext('2d').measureText(this.text);
        return Math.abs(localX) <= metrics.width / 2 + 5 && Math.abs(localY) <= this.fontSize / 2 + 5;
    }
}

// Freehand Component Class
class FreehandComponent {
    constructor(points) {
        this.id = Date.now().toString(36) + Math.random().toString(36).substr(2);
        this.type = 'freehand';
        this.name = 'Freehand';
        this.points = points || [];
        this.selected = false;
        this.color = '#60a5fa';
        this.strokeWidth = 2;
        this.smooth = true;
        this.zIndex = 5;
    }

    draw(ctx) {
        if (this.points.length < 2) return;
        
        ctx.save();
        ctx.strokeStyle = this.selected ? '#3b82f6' : this.color;
        ctx.lineWidth = this.selected ? this.strokeWidth + 2 : this.strokeWidth;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        
        ctx.beginPath();
        if (this.smooth && this.points.length > 2) {
            // 부드러운 곡선 그리기
            ctx.moveTo(this.points[0].x, this.points[0].y);
            for (let i = 1; i < this.points.length - 2; i++) {
                const xc = (this.points[i].x + this.points[i + 1].x) / 2;
                const yc = (this.points[i].y + this.points[i + 1].y) / 2;
                ctx.quadraticCurveTo(this.points[i].x, this.points[i].y, xc, yc);
            }
            ctx.quadraticCurveTo(
                this.points[this.points.length - 2].x,
                this.points[this.points.length - 2].y,
                this.points[this.points.length - 1].x,
                this.points[this.points.length - 1].y
            );
        } else {
            // 직선으로 연결
            ctx.moveTo(this.points[0].x, this.points[0].y);
            for (let i = 1; i < this.points.length; i++) {
                ctx.lineTo(this.points[i].x, this.points[i].y);
            }
        }
        ctx.stroke();
        
        if (this.selected && this.points.length > 0) {
            ctx.fillStyle = this.color;
            this.points.forEach(point => {
                ctx.beginPath();
                ctx.arc(point.x, point.y, 3, 0, Math.PI * 2);
                ctx.fill();
            });
        }
        ctx.restore();
    }

    contains(mx, my) {
        const threshold = 5;
        for (let i = 0; i < this.points.length - 1; i++) {
            const p1 = this.points[i];
            const p2 = this.points[i + 1];
            const dx = p2.x - p1.x;
            const dy = p2.y - p1.y;
            const length = Math.sqrt(dx * dx + dy * dy);
            if (length === 0) continue;
            const t = Math.max(0, Math.min(1, ((mx - p1.x) * dx + (my - p1.y) * dy) / (length * length)));
            const projX = p1.x + t * dx;
            const projY = p1.y + t * dy;
            const dist = Math.sqrt((mx - projX) * (mx - projX) + (my - projY) * (my - projY));
            if (dist <= threshold) return true;
        }
        return false;
    }
}