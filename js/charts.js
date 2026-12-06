/* ==========================================================================
   Grand Plaza Hotel - Canvas Charts Renderer (Zero External Dependencies)
   ========================================================================== */

(function (global) {
    'use strict';

    function setupCanvas(canvas) {
        if (!canvas || !canvas.parentElement) return null;
        const rect = canvas.parentElement.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return null;

        const dpr = global.devicePixelRatio || 1;
        canvas.width = Math.floor(rect.width * dpr);
        canvas.height = Math.floor(rect.height * dpr);

        const ctx = canvas.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        return { ctx, width: rect.width, height: rect.height };
    }

    function drawTrendChart(canvas, reports, reportType) {
        const setup = setupCanvas(canvas);
        if (!setup) return;

        const { ctx, width, height } = setup;
        ctx.clearRect(0, 0, width, height);

        const ordered = [...reports].reverse();
        if (ordered.length === 0) {
            drawEmptyMessage(ctx, width, height, 'No report data available for this range.');
            return;
        }

        const padding = { top: 24, right: 24, bottom: 40, left: 56 };
        const plotW = width - padding.left - padding.right;
        const plotH = height - padding.top - padding.bottom;

        const metricConfig = {
            occupancy: {
                values: ordered.map(r => r.occupancyRate),
                min: 0,
                max: 100,
                format: v => `${Math.round(v)}%`,
                color: '#1a365d',
                fill: 'rgba(26, 54, 93, 0.14)'
            },
            revenue: {
                values: ordered.map(r => r.revenue),
                min: 0,
                max: Math.max(...ordered.map(r => r.revenue), 5000) * 1.15,
                format: v => `$${Math.round(v / 1000)}k`,
                color: '#d4af37',
                fill: 'rgba(212, 175, 55, 0.18)'
            },
            guest: {
                values: ordered.map(r => r.rating),
                min: 3.5,
                max: 5.0,
                format: v => v.toFixed(1),
                color: '#16a34a',
                fill: 'rgba(22, 163, 74, 0.14)'
            },
            staff: {
                values: ordered.map(r => r.bookings),
                min: 0,
                max: Math.max(...ordered.map(r => r.bookings), 10) * 1.2,
                format: v => `${Math.round(v)}`,
                color: '#0284c7',
                fill: 'rgba(2, 132, 199, 0.15)'
            }
        };

        const cfg = metricConfig[reportType] || metricConfig.occupancy;
        const values = cfg.values;
        const range = cfg.max - cfg.min || 1;

        // Horizontal grid lines & Y labels
        ctx.font = '12px Montserrat, sans-serif';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        const steps = 4;
        for (let i = 0; i <= steps; i++) {
            const ratio = i / steps;
            const y = padding.top + plotH - ratio * plotH;
            const val = cfg.min + ratio * range;

            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(padding.left, y);
            ctx.lineTo(padding.left + plotW, y);
            ctx.stroke();

            ctx.fillStyle = '#64748b';
            ctx.fillText(cfg.format(val), padding.left - 10, y);
        }

        const points = values.map((v, idx) => {
            const x = values.length === 1
                ? padding.left + plotW / 2
                : padding.left + (idx / (values.length - 1)) * plotW;
            const y = padding.top + plotH - ((v - cfg.min) / range) * plotH;
            return { x, y, val: v, label: ordered[idx].date.slice(5) };
        });

        // Area fill
        if (points.length > 1) {
            ctx.beginPath();
            ctx.moveTo(points[0].x, padding.top + plotH);
            points.forEach(p => ctx.lineTo(p.x, p.y));
            ctx.lineTo(points[points.length - 1].x, padding.top + plotH);
            ctx.closePath();
            ctx.fillStyle = cfg.fill;
            ctx.fill();

            // Line stroke
            ctx.beginPath();
            points.forEach((p, idx) => {
                if (idx === 0) ctx.moveTo(p.x, p.y);
                else ctx.lineTo(p.x, p.y);
            });
            ctx.strokeStyle = cfg.color;
            ctx.lineWidth = 3;
            ctx.lineJoin = 'round';
            ctx.lineCap = 'round';
            ctx.stroke();
        }

        // Data points & X labels
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        points.forEach((p, idx) => {
            ctx.beginPath();
            ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
            ctx.fillStyle = '#ffffff';
            ctx.fill();
            ctx.lineWidth = 3;
            ctx.strokeStyle = cfg.color;
            ctx.stroke();

            ctx.fillStyle = '#475569';
            ctx.font = '11px Montserrat, sans-serif';
            if (points.length <= 8 || idx % 2 === 0) {
                ctx.fillText(p.label, p.x, padding.top + plotH + 12);
            }
        });
    }

    function drawRevenueByTierChart(canvas, rooms, reservations) {
        const setup = setupCanvas(canvas);
        if (!setup) return;

        const { ctx, width, height } = setup;
        ctx.clearRect(0, 0, width, height);

        const roomTypeByNumber = new Map();
        rooms.forEach(r => roomTypeByNumber.set(String(r.id), r.type));

        const totals = {
            standard: 0,
            deluxe: 0,
            suite: 0,
            presidential: 0
        };

        reservations.forEach(res => {
            if (res.status === 'cancelled' || res.status === 'no-show') return;
            const type = roomTypeByNumber.get(String(res.room)) || 'standard';
            totals[type] = (totals[type] || 0) + (Number(res.amount) || 0);
        });

        const bars = [
            { label: 'Standard', value: totals.standard, color: '#0284c7' },
            { label: 'Deluxe', value: totals.deluxe, color: '#1a365d' },
            { label: 'Suite', value: totals.suite, color: '#d4af37' },
            { label: 'Presidential', value: totals.presidential, color: '#16a34a' }
        ];

        const maxVal = Math.max(...bars.map(b => b.value), 500);
        const padding = { top: 24, right: 20, bottom: 42, left: 58 };
        const plotW = width - padding.left - padding.right;
        const plotH = height - padding.top - padding.bottom;
        const slotW = plotW / bars.length;
        const barW = Math.min(56, slotW * 0.56);

        // Grid
        ctx.font = '11px Montserrat, sans-serif';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        for (let i = 0; i <= 4; i++) {
            const y = padding.top + plotH - (i / 4) * plotH;
            const v = (i / 4) * maxVal;
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(padding.left, y);
            ctx.lineTo(padding.left + plotW, y);
            ctx.stroke();

            ctx.fillStyle = '#64748b';
            ctx.fillText(`$${Math.round(v)}`, padding.left - 8, y);
        }

        bars.forEach((b, idx) => {
            const barH = (b.value / maxVal) * plotH;
            const x = padding.left + idx * slotW + (slotW - barW) / 2;
            const y = padding.top + plotH - barH;

            ctx.fillStyle = b.color;
            drawRoundedTopRect(ctx, x, y, barW, barH, 6);

            // Value above bar
            ctx.fillStyle = '#1e293b';
            ctx.font = '600 11px Montserrat, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'bottom';
            ctx.fillText(`$${b.value.toLocaleString()}`, x + barW / 2, y - 5);

            // Label below bar
            ctx.fillStyle = '#475569';
            ctx.font = '12px Montserrat, sans-serif';
            ctx.textBaseline = 'top';
            ctx.fillText(b.label, x + barW / 2, padding.top + plotH + 12);
        });
    }

    function drawFeedbackChart(canvas) {
        const setup = setupCanvas(canvas);
        if (!setup) return;

        const { ctx, width, height } = setup;
        ctx.clearRect(0, 0, width, height);

        const categories = [
            { label: 'Cleanliness', score: 4.9, color: '#16a34a' },
            { label: 'Staff Service', score: 4.9, color: '#1a365d' },
            { label: 'Location', score: 4.8, color: '#d4af37' },
            { label: 'Amenities', score: 4.7, color: '#0284c7' },
            { label: 'Dining', score: 4.6, color: '#c19a6b' }
        ];

        const padding = { top: 20, right: 54, bottom: 20, left: 108 };
        const plotW = width - padding.left - padding.right;
        const plotH = height - padding.top - padding.bottom;
        const rowH = plotH / categories.length;
        const barH = Math.min(24, rowH * 0.54);

        categories.forEach((cat, idx) => {
            const cy = padding.top + idx * rowH + rowH / 2;
            const y = cy - barH / 2;

            ctx.fillStyle = '#334155';
            ctx.font = '600 12px Montserrat, sans-serif';
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            ctx.fillText(cat.label, padding.left - 12, cy);

            // Track
            ctx.fillStyle = '#e2e8f0';
            drawRoundedRect(ctx, padding.left, y, plotW, barH, barH / 2);

            // Fill
            const fillW = (cat.score / 5) * plotW;
            ctx.fillStyle = cat.color;
            drawRoundedRect(ctx, padding.left, y, fillW, barH, barH / 2);

            // Score text
            ctx.fillStyle = '#1e293b';
            ctx.font = '700 12px Montserrat, sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(`${cat.score.toFixed(1)}/5`, padding.left + plotW + 10, cy);
        });
    }

    function drawRoundedRect(ctx, x, y, w, h, r) {
        const radius = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + w - radius, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
        ctx.lineTo(x + w, y + h - radius);
        ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
        ctx.lineTo(x + radius, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
        ctx.closePath();
        ctx.fill();
    }

    function drawRoundedTopRect(ctx, x, y, w, h, r) {
        if (h <= 0) return;
        const radius = Math.min(r, w / 2, h);
        ctx.beginPath();
        ctx.moveTo(x, y + h);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
        ctx.lineTo(x + w - radius, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
        ctx.lineTo(x + w, y + h);
        ctx.closePath();
        ctx.fill();
    }

    function drawEmptyMessage(ctx, width, height, text) {
        ctx.fillStyle = '#64748b';
        ctx.font = '14px Montserrat, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, width / 2, height / 2);
    }

    global.HotelCharts = {
        renderAll(reports, rooms, reservations, reportType) {
            drawTrendChart(document.getElementById('occupancyChart'), reports, reportType);
            drawRevenueByTierChart(document.getElementById('revenueChart'), rooms, reservations);
            drawFeedbackChart(document.getElementById('feedbackChart'));
        }
    };
})(window);
