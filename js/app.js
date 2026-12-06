/* ==========================================================================
   Grand Plaza Hotel Management System - Application Controller
   ========================================================================== */

(function (global) {
    'use strict';

    const STORAGE_KEY = 'grandPlazaHotelData_v1';
    const { IMAGE_URLS, ROOM_RATES, ROOM_LABELS, createSeedData } = global.HotelDataConfig;

    let hotelData = loadState();
    let modalMode = 'edit'; // 'add' | 'edit'
    let activeEntityType = '';
    let toastTimer = null;
    let pendingConfirmAction = null;

    /* ----------------------------------------------------------------------
       Utilities
       ---------------------------------------------------------------------- */

    function loadState() {
        try {
            const raw = global.localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (
                    parsed &&
                    Array.isArray(parsed.rooms) &&
                    Array.isArray(parsed.customers) &&
                    Array.isArray(parsed.reservations) &&
                    Array.isArray(parsed.staff) &&
                    Array.isArray(parsed.services) &&
                    Array.isArray(parsed.reports)
                ) {
                    return parsed;
                }
            }
        } catch (err) {
            // Fall back to fresh seed data if storage is unavailable or corrupted
        }
        return createSeedData();
    }

    function saveState() {
        try {
            global.localStorage.setItem(STORAGE_KEY, JSON.stringify(hotelData));
        } catch (err) {
            // Ignore storage quota errors cleanly
        }
    }

    function escapeHtml(value) {
        return String(value ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function safeImageUrl(url, fallback) {
        const candidate = String(url || '').trim();
        if (/^https?:\/\//i.test(candidate)) {
            return candidate;
        }
        return fallback;
    }

    function capitalizeWords(text) {
        return String(text || '')
            .split(/[-\s]+/)
            .filter(Boolean)
            .map(w => w.charAt(0).toUpperCase() + w.slice(1))
            .join(' ');
    }

    function formatIsoDate(date) {
        return date.toISOString().split('T')[0];
    }

    function generateNextId(items, prefix) {
        const maxNum = items.reduce((max, item) => {
            const match = String(item.id || '').match(/(\d+)$/);
            const num = match ? parseInt(match[1], 10) : 0;
            return Math.max(max, num);
        }, 0);
        return `${prefix}-${String(maxNum + 1).padStart(3, '0')}`;
    }

    function showToast(message, type = 'success') {
        const toast = document.getElementById('toast');
        const toastMsg = document.getElementById('toastMessage');
        const toastIcon = document.getElementById('toastIcon');

        const iconMap = {
            success: 'fas fa-check-circle',
            error: 'fas fa-exclamation-circle',
            warning: 'fas fa-exclamation-triangle',
            info: 'fas fa-info-circle'
        };

        toastMsg.textContent = message;
        toastIcon.className = iconMap[type] || iconMap.success;
        toast.className = `toast ${type}`;
        toast.style.display = 'flex';

        if (toastTimer) {
            clearTimeout(toastTimer);
        }
        toastTimer = setTimeout(() => {
            toast.style.display = 'none';
        }, 3400);
    }

    /* ----------------------------------------------------------------------
       Confirmation & Modals
       ---------------------------------------------------------------------- */

    function openConfirmModal({ title, message, okLabel = 'Confirm', okClass = 'btn-danger', onConfirm }) {
        document.getElementById('confirmModalTitle').innerHTML =
            `<i class="fas fa-exclamation-triangle"></i> ${escapeHtml(title)}`;
        document.getElementById('confirmModalMessage').textContent = message;

        const okBtn = document.getElementById('confirmOkBtn');
        okBtn.textContent = okLabel;
        okBtn.className = `btn ${okClass}`;

        pendingConfirmAction = onConfirm;
        document.getElementById('confirmModal').classList.add('active');
    }

    function closeAllModals() {
        document.querySelectorAll('.modal').forEach(modal => modal.classList.remove('active'));
        pendingConfirmAction = null;
    }

    /* ----------------------------------------------------------------------
       Navigation & Map
       ---------------------------------------------------------------------- */

    function switchSection(sectionId) {
        const targetSection = document.getElementById(sectionId);
        if (!targetSection) return;

        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.toggle('active', link.dataset.section === sectionId);
        });

        document.querySelectorAll('.content-section').forEach(section => {
            section.classList.toggle('active', section.id === sectionId);
        });

        // Collapse mobile navigation menu after selection
        document.getElementById('navLinks').classList.remove('open');
        document.getElementById('navRightActions').classList.remove('open');

        if (sectionId === 'reports') {
            renderReportsSection();
        }
    }

    /* ----------------------------------------------------------------------
       Dashboard KPIs & Booking Preview
       ---------------------------------------------------------------------- */

    function updateDashboardStats() {
        const totalRooms = hotelData.rooms.length;
        const availableRooms = hotelData.rooms.filter(r => r.status === 'available').length;
        const occupiedRooms = hotelData.rooms.filter(r => r.status === 'occupied').length;
        const reservedRooms = hotelData.rooms.filter(r => r.status === 'reserved').length;
        const occupancyRate = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;

        const activeRevenue = hotelData.reservations
            .filter(r => r.status === 'confirmed' || r.status === 'checked-in')
            .reduce((sum, r) => sum + (Number(r.amount) || 0), 0);

        document.getElementById('totalRooms').textContent = totalRooms;
        document.getElementById('availableRooms').textContent =
            `${availableRooms} available • ${reservedRooms} reserved`;
        document.getElementById('occupancyRate').textContent = `${occupancyRate}%`;
        document.getElementById('occupancyDesc').textContent =
            `${occupiedRooms} of ${totalRooms} rooms occupied`;
        document.getElementById('occupancyProgress').style.width = `${occupancyRate}%`;
        document.getElementById('todayRevenue').textContent = `$${activeRevenue.toLocaleString()}`;
    }

    function updateBookingPreview() {
        const summaryEl = document.getElementById('bookingSummary');
        const checkIn = document.getElementById('checkin').value;
        const checkOut = document.getElementById('checkout').value;
        const roomType = document.getElementById('roomType').value;

        if (!checkIn || !checkOut || !roomType) {
            summaryEl.innerHTML = '<span>Select a room type &amp; valid dates to preview estimate.</span>';
            return;
        }

        const nights = Math.round((new Date(checkOut) - new Date(checkIn)) / (1000 * 60 * 60 * 24));
        if (!Number.isFinite(nights) || nights <= 0) {
            summaryEl.innerHTML = '<span style="color: var(--danger);">Check-out date must be after check-in date.</span>';
            return;
        }

        const rate = ROOM_RATES[roomType] || 0;
        const total = rate * nights;
        const availableCount = hotelData.rooms.filter(r => r.type === roomType && r.status === 'available').length;
        const availabilityText = availableCount > 0
            ? `${availableCount} room(s) available`
            : 'No rooms currently available';

        summaryEl.innerHTML = `
            <span>${nights} night(s) &bull; ${escapeHtml(ROOM_LABELS[roomType] || roomType)} ($${rate}/night) &bull; <em>${availabilityText}</em></span>
            <strong>Est. Total: $${total.toLocaleString()}</strong>
        `;
    }

    /* ----------------------------------------------------------------------
       Rendering Functions
       ---------------------------------------------------------------------- */

    function renderRoomStatus() {
        const roomList = document.getElementById('roomStatusList');
        roomList.innerHTML = '';

        hotelData.rooms.forEach(room => {
            const el = document.createElement('div');
            el.className = `room-item room-${room.status}`;
            el.dataset.roomId = room.id;
            el.setAttribute('role', 'button');
            el.setAttribute('tabindex', '0');
            el.innerHTML = `
                <span class="room-item-number">Room ${escapeHtml(room.id)}</span>
                <span class="room-item-meta">${escapeHtml(room.type)} &bull; ${escapeHtml(room.status)}</span>
            `;
            roomList.appendChild(el);
        });
    }

    function renderRoomsTable(filteredRooms = null) {
        const rooms = filteredRooms || hotelData.rooms;
        const table = document.getElementById('roomsTable');
        table.innerHTML = '';

        if (rooms.length === 0) {
            table.innerHTML = '<tr><td colspan="7" class="empty-state">No rooms match your search or filters.</td></tr>';
            return;
        }

        const badgeMap = {
            available: 'status-available',
            occupied: 'status-occupied',
            maintenance: 'status-maintenance',
            reserved: 'status-checkin'
        };

        rooms.forEach(room => {
            const row = document.createElement('tr');
            const imgSrc = safeImageUrl(room.image, IMAGE_URLS.rooms.standard[0]);
            const badgeClass = badgeMap[room.status] || 'status-available';

            row.innerHTML = `
                <td><img src="${escapeHtml(imgSrc)}" alt="Room ${escapeHtml(room.id)}" class="room-img"></td>
                <td><strong>#${escapeHtml(room.id)}</strong></td>
                <td>${escapeHtml(capitalizeWords(room.type))}</td>
                <td>${escapeHtml(room.bed)}</td>
                <td>$${Number(room.rate).toLocaleString()}/night</td>
                <td><span class="status-badge ${badgeClass}">${escapeHtml(capitalizeWords(room.status))}</span></td>
                <td>
                    <div class="table-actions">
                        <button type="button" class="btn btn-sm btn-info" data-action="view" data-entity="room" data-id="${escapeHtml(room.id)}" title="View Details">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button type="button" class="btn btn-sm btn-warning" data-action="edit" data-entity="room" data-id="${escapeHtml(room.id)}" title="Edit Room">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button type="button" class="btn btn-sm btn-danger" data-action="delete" data-entity="room" data-id="${escapeHtml(room.id)}" title="Delete Room">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            `;
            table.appendChild(row);
        });
    }

    function renderVIPCustomers() {
        const vipContainer = document.getElementById('vipCustomers');
        const vips = hotelData.customers.filter(c => c.type === 'vip');
        vipContainer.innerHTML = '';

        if (vips.length === 0) {
            vipContainer.innerHTML = '<p class="card-desc">No VIP customers registered yet.</p>';
            return;
        }

        vips.forEach(customer => {
            const card = document.createElement('div');
            card.className = 'customer-card';
            card.dataset.customerId = customer.id;
            const imgSrc = safeImageUrl(customer.image, IMAGE_URLS.customers[0]);

            card.innerHTML = `
                <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(customer.name)}" class="customer-img">
                <div class="customer-info">
                    <h4>${escapeHtml(customer.name)}</h4>
                    <p><i class="fas fa-crown" style="color: var(--secondary);"></i> VIP &bull; ${escapeHtml(customer.visits)} visits</p>
                    <p><i class="fas fa-phone"></i> ${escapeHtml(customer.phone)}</p>
                    <p><i class="fas fa-wallet"></i> $${Number(customer.totalSpent).toLocaleString()} spent</p>
                </div>
            `;
            vipContainer.appendChild(card);
        });
    }

    function renderCustomersTable(filteredCustomers = null) {
        const customers = filteredCustomers || hotelData.customers;
        const table = document.getElementById('customersTable');
        table.innerHTML = '';

        if (customers.length === 0) {
            table.innerHTML = '<tr><td colspan="8" class="empty-state">No customers match your search or filters.</td></tr>';
            return;
        }

        const badgeMap = {
            active: 'status-available',
            inactive: 'status-checkout',
            blacklisted: 'status-occupied'
        };

        customers.forEach(customer => {
            const row = document.createElement('tr');
            const imgSrc = safeImageUrl(customer.image, IMAGE_URLS.customers[0]);
            const badgeClass = badgeMap[customer.status] || 'status-available';

            row.innerHTML = `
                <td><img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(customer.name)}" class="customer-img"></td>
                <td>
                    <strong>${escapeHtml(customer.name)}</strong>
                    ${customer.company ? `<br><small style="color:var(--muted-text);">${escapeHtml(customer.company)}</small>` : ''}
                </td>
                <td>${escapeHtml(customer.email)}<br><small style="color:var(--muted-text);">${escapeHtml(customer.phone)}</small></td>
                <td>${escapeHtml(customer.type === 'vip' ? 'VIP' : capitalizeWords(customer.type))}</td>
                <td>${Number(customer.visits)}</td>
                <td>$${Number(customer.totalSpent).toLocaleString()}</td>
                <td><span class="status-badge ${badgeClass}">${escapeHtml(capitalizeWords(customer.status))}</span></td>
                <td>
                    <div class="table-actions">
                        <button type="button" class="btn btn-sm btn-info" data-action="view" data-entity="customer" data-id="${escapeHtml(customer.id)}" title="View Details">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button type="button" class="btn btn-sm btn-warning" data-action="edit" data-entity="customer" data-id="${escapeHtml(customer.id)}" title="Edit Customer">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button type="button" class="btn btn-sm btn-danger" data-action="delete" data-entity="customer" data-id="${escapeHtml(customer.id)}" title="Delete Customer">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            `;
            table.appendChild(row);
        });
    }

    function renderReservationsTable(filteredReservations = null) {
        const reservations = filteredReservations || hotelData.reservations;
        const table = document.getElementById('reservationsTable');
        table.innerHTML = '';

        if (reservations.length === 0) {
            table.innerHTML = '<tr><td colspan="8" class="empty-state">No reservations match your search or filters.</td></tr>';
            return;
        }

        const badgeMap = {
            confirmed: 'status-available',
            'checked-in': 'status-checkin',
            'checked-out': 'status-checkout',
            cancelled: 'status-occupied',
            'no-show': 'status-maintenance'
        };

        reservations.forEach(res => {
            const row = document.createElement('tr');
            const badgeClass = badgeMap[res.status] || 'status-checkin';

            let quickBtn = '';
            if (res.status === 'confirmed') {
                quickBtn = `<button type="button" class="btn btn-sm btn-success" data-action="checkin" data-entity="reservation" data-id="${escapeHtml(res.id)}" title="Check In"><i class="fas fa-sign-in-alt"></i></button>`;
            } else if (res.status === 'checked-in') {
                quickBtn = `<button type="button" class="btn btn-sm btn-secondary" data-action="checkout" data-entity="reservation" data-id="${escapeHtml(res.id)}" title="Check Out"><i class="fas fa-sign-out-alt"></i></button>`;
            }

            row.innerHTML = `
                <td><strong>${escapeHtml(res.id)}</strong></td>
                <td>${escapeHtml(res.guestName)}</td>
                <td>Room ${escapeHtml(res.room)}</td>
                <td>${escapeHtml(res.checkIn)}</td>
                <td>${escapeHtml(res.checkOut)}</td>
                <td>$${Number(res.amount).toLocaleString()}</td>
                <td><span class="status-badge ${badgeClass}">${escapeHtml(capitalizeWords(res.status))}</span></td>
                <td>
                    <div class="table-actions">
                        ${quickBtn}
                        <button type="button" class="btn btn-sm btn-info" data-action="view" data-entity="reservation" data-id="${escapeHtml(res.id)}" title="View Details">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button type="button" class="btn btn-sm btn-warning" data-action="edit" data-entity="reservation" data-id="${escapeHtml(res.id)}" title="Edit Reservation">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button type="button" class="btn btn-sm btn-danger" data-action="delete" data-entity="reservation" data-id="${escapeHtml(res.id)}" title="Delete Reservation">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            `;
            table.appendChild(row);
        });
    }

    function renderStaffTable(filteredStaff = null) {
        const staff = filteredStaff || hotelData.staff;
        const table = document.getElementById('staffTable');
        table.innerHTML = '';

        if (staff.length === 0) {
            table.innerHTML = '<tr><td colspan="7" class="empty-state">No staff members match your search or filters.</td></tr>';
            return;
        }

        const badgeMap = {
            active: 'status-available',
            'on-leave': 'status-maintenance',
            inactive: 'status-occupied'
        };

        staff.forEach((member, idx) => {
            const row = document.createElement('tr');
            const imgSrc = safeImageUrl(member.image, IMAGE_URLS.staff[idx % IMAGE_URLS.staff.length]);
            const badgeClass = badgeMap[member.status] || 'status-available';

            row.innerHTML = `
                <td><img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(member.name)}" class="staff-img"></td>
                <td><strong>${escapeHtml(member.name)}</strong></td>
                <td>${escapeHtml(member.position)}</td>
                <td>${escapeHtml(capitalizeWords(member.department))}</td>
                <td>${escapeHtml(member.contact)}<br><small style="color:var(--muted-text);">${escapeHtml(member.phone || '')}</small></td>
                <td><span class="status-badge ${badgeClass}">${escapeHtml(capitalizeWords(member.status))}</span></td>
                <td>
                    <div class="table-actions">
                        <button type="button" class="btn btn-sm btn-info" data-action="view" data-entity="staff" data-id="${escapeHtml(member.id)}" title="View Details">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button type="button" class="btn btn-sm btn-warning" data-action="edit" data-entity="staff" data-id="${escapeHtml(member.id)}" title="Edit Staff">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button type="button" class="btn btn-sm btn-danger" data-action="delete" data-entity="staff" data-id="${escapeHtml(member.id)}" title="Delete Staff">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            `;
            table.appendChild(row);
        });
    }

    function renderServicesTable() {
        const table = document.getElementById('servicesTable');
        table.innerHTML = '';

        if (hotelData.services.length === 0) {
            table.innerHTML = '<tr><td colspan="7" class="empty-state">No hotel services configured.</td></tr>';
            return;
        }

        const badgeMap = {
            active: 'status-available',
            seasonal: 'status-maintenance',
            inactive: 'status-occupied'
        };

        hotelData.services.forEach((svc, idx) => {
            const row = document.createElement('tr');
            const imgSrc = safeImageUrl(svc.image, IMAGE_URLS.services[idx % IMAGE_URLS.services.length]);
            const badgeClass = badgeMap[svc.status] || 'status-available';

            row.innerHTML = `
                <td><img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(svc.name)}" class="service-img"></td>
                <td><strong>${escapeHtml(svc.name)}</strong></td>
                <td>${escapeHtml(capitalizeWords(svc.department))}</td>
                <td>${escapeHtml(svc.availability)}</td>
                <td>${escapeHtml(svc.price)}</td>
                <td><span class="status-badge ${badgeClass}">${escapeHtml(capitalizeWords(svc.status))}</span></td>
                <td>
                    <div class="table-actions">
                        <button type="button" class="btn btn-sm btn-info" data-action="view" data-entity="service" data-id="${escapeHtml(svc.id)}" title="View Details">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button type="button" class="btn btn-sm btn-warning" data-action="edit" data-entity="service" data-id="${escapeHtml(svc.id)}" title="Edit Service">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button type="button" class="btn btn-sm btn-danger" data-action="delete" data-entity="service" data-id="${escapeHtml(svc.id)}" title="Delete Service">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            `;
            table.appendChild(row);
        });
    }

    function getFilteredReports() {
        const period = document.getElementById('reportPeriod').value;
        const startDate = document.getElementById('reportStartDate').value;
        const endDate = document.getElementById('reportEndDate').value;

        let list = [...hotelData.reports].sort((a, b) => b.date.localeCompare(a.date));

        if (period === 'today') {
            list = list.slice(0, 1);
        } else if (period === 'week') {
            list = list.slice(0, 7);
        } else if (period === 'custom') {
            list = list.filter(r => {
                const afterStart = !startDate || r.date >= startDate;
                const beforeEnd = !endDate || r.date <= endDate;
                return afterStart && beforeEnd;
            });
        }
        return list;
    }

    function renderReportsSection() {
        const reportType = document.getElementById('reportType').value;
        const period = document.getElementById('reportPeriod').value;
        const filtered = getFilteredReports();

        const subtitleMap = {
            occupancy: 'Occupancy Rate (%)',
            revenue: 'Daily Revenue ($)',
            guest: 'Guest Rating (out of 5.0)',
            staff: 'Total Daily Bookings'
        };
        document.getElementById('trendChartSubtitle').textContent =
            `${subtitleMap[reportType] || 'Performance'} • ${capitalizeWords(period)}`;

        const table = document.getElementById('reportsTable');
        table.innerHTML = '';

        if (filtered.length === 0) {
            table.innerHTML = '<tr><td colspan="6" class="empty-state">No report records found for the selected date range.</td></tr>';
        } else {
            filtered.forEach(r => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${escapeHtml(r.date)}</td>
                    <td>${Number(r.occupancyRate)}%</td>
                    <td>$${Number(r.revenue).toLocaleString()}</td>
                    <td>${Number(r.newGuests)}</td>
                    <td>${Number(r.rating).toFixed(1)} &#9733;</td>
                    <td>${Number(r.bookings)}</td>
                `;
                table.appendChild(row);
            });
        }

        if (global.HotelCharts) {
            global.HotelCharts.renderAll(filtered, hotelData.rooms, hotelData.reservations, reportType);
        }
    }

    function exportReportsCsv() {
        const filtered = getFilteredReports();
        if (filtered.length === 0) {
            showToast('No report rows to export for this filter.', 'warning');
            return;
        }

        const headers = ['Date', 'Occupancy Rate (%)', 'Revenue ($)', 'New Guests', 'Avg Rating', 'Total Bookings'];
        const rows = filtered.map(r => [
            r.date,
            r.occupancyRate,
            r.revenue,
            r.newGuests,
            r.rating,
            r.bookings
        ]);

        const csvContent = [headers, ...rows]
            .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
            .join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `grand-plaza-report-${formatIsoDate(new Date())}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        showToast('Report exported as CSV successfully.', 'success');
    }

    /* ----------------------------------------------------------------------
       Search & Filters
       ---------------------------------------------------------------------- */

    function filterRooms() {
        const term = document.getElementById('roomSearch').value.trim().toLowerCase();
        const type = document.getElementById('roomTypeFilter').value;
        const status = document.getElementById('roomStatusFilter').value;

        const filtered = hotelData.rooms.filter(room => {
            const matchesSearch = !term ||
                String(room.id).includes(term) ||
                room.type.toLowerCase().includes(term) ||
                room.bed.toLowerCase().includes(term) ||
                room.amenities.toLowerCase().includes(term) ||
                room.status.toLowerCase().includes(term);
            const matchesType = !type || room.type === type;
            const matchesStatus = !status || room.status === status;
            return matchesSearch && matchesType && matchesStatus;
        });

        renderRoomsTable(filtered);
    }

    function filterCustomers() {
        const term = document.getElementById('customerSearch').value.trim().toLowerCase();
        const type = document.getElementById('customerTypeFilter').value;
        const status = document.getElementById('customerStatusFilter').value;

        const filtered = hotelData.customers.filter(c => {
            const matchesSearch = !term ||
                c.name.toLowerCase().includes(term) ||
                c.email.toLowerCase().includes(term) ||
                c.phone.toLowerCase().includes(term) ||
                (c.company || '').toLowerCase().includes(term) ||
                c.id.toLowerCase().includes(term);
            const matchesType = !type || c.type === type;
            const matchesStatus = !status || c.status === status;
            return matchesSearch && matchesType && matchesStatus;
        });

        renderCustomersTable(filtered);
    }

    function filterReservations() {
        const term = document.getElementById('reservationSearch').value.trim().toLowerCase();
        const status = document.getElementById('reservationStatusFilter').value;
        const dateFilter = document.getElementById('reservationDateFilter').value;

        const filtered = hotelData.reservations.filter(r => {
            const matchesSearch = !term ||
                r.id.toLowerCase().includes(term) ||
                r.guestName.toLowerCase().includes(term) ||
                String(r.room).toLowerCase().includes(term);
            const matchesStatus = !status || r.status === status;
            const matchesDate = !dateFilter || (r.checkIn <= dateFilter && r.checkOut >= dateFilter);
            return matchesSearch && matchesStatus && matchesDate;
        });

        renderReservationsTable(filtered);
    }

    function filterStaff() {
        const term = document.getElementById('staffSearch').value.trim().toLowerCase();
        const dept = document.getElementById('staffDeptFilter').value;
        const status = document.getElementById('staffStatusFilter').value;

        const filtered = hotelData.staff.filter(s => {
            const matchesSearch = !term ||
                s.name.toLowerCase().includes(term) ||
                s.position.toLowerCase().includes(term) ||
                s.department.toLowerCase().includes(term) ||
                s.contact.toLowerCase().includes(term);
            const matchesDept = !dept || s.department === dept;
            const matchesStatus = !status || s.status === status;
            return matchesSearch && matchesDept && matchesStatus;
        });

        renderStaffTable(filtered);
    }

    function refreshEntityViews(entity) {
        if (entity === 'room') {
            filterRooms();
            renderRoomStatus();
            updateDashboardStats();
            updateBookingPreview();
        } else if (entity === 'customer') {
            filterCustomers();
            renderVIPCustomers();
        } else if (entity === 'reservation') {
            filterReservations();
            updateDashboardStats();
        } else if (entity === 'staff') {
            filterStaff();
        } else if (entity === 'service') {
            renderServicesTable();
        }
    }

    /* ----------------------------------------------------------------------
       View Details Modal (Replaces window.alert)
       ---------------------------------------------------------------------- */

    function openDetailsModal(entity, id) {
        const modal = document.getElementById('detailsModal');
        const titleEl = document.getElementById('detailsModalTitle');
        const bodyEl = document.getElementById('detailsModalBody');

        if (entity === 'room') {
            const room = hotelData.rooms.find(r => r.id === Number(id));
            if (!room) return;
            const imgSrc = safeImageUrl(room.image, IMAGE_URLS.rooms.standard[0]);

            const features = [
                `${room.bed} bed with luxury linens`,
                'En-suite marble bathroom with rain shower',
                'High-speed Wi-Fi & 4K Smart TV',
                'Climate control & ergonomic workspace'
            ];
            if (['deluxe', 'suite', 'presidential'].includes(room.type)) {
                features.push('Curated minibar & espresso station');
            }
            if (['suite', 'presidential'].includes(room.type)) {
                features.push('Separate living area & kitchenette');
            }
            if (room.type === 'presidential') {
                features.push('Private Jacuzzi, terrace & dedicated butler');
            }

            titleEl.innerHTML = `<i class="fas fa-bed"></i> Room #${escapeHtml(room.id)} Details`;
            bodyEl.innerHTML = `
                <div class="room-detail-container">
                    <div class="room-detail-img" style="background-image: url('${escapeHtml(imgSrc)}');">
                        <span>${escapeHtml(ROOM_LABELS[room.type] || capitalizeWords(room.type))}</span>
                    </div>
                    <div class="detail-info">
                        <h4>Room #${escapeHtml(room.id)} &bull; $${Number(room.rate).toLocaleString()}/night</h4>
                        <ul class="detail-meta-list">
                            <li><strong>Status</strong><span>${escapeHtml(capitalizeWords(room.status))}</span></li>
                            <li><strong>Bed Type</strong><span>${escapeHtml(room.bed)}</span></li>
                            <li><strong>Size</strong><span>${escapeHtml(room.size)}</span></li>
                            <li><strong>Capacity</strong><span>Up to ${escapeHtml(room.maxGuests)} guests</span></li>
                            <li><strong>Amenities</strong><span>${escapeHtml(room.amenities)}</span></li>
                        </ul>
                        <ul class="detail-features">
                            ${features.map(f => `<li><i class="fas fa-check-circle"></i>${escapeHtml(f)}</li>`).join('')}
                        </ul>
                    </div>
                </div>
                <div class="action-buttons">
                    <button type="button" class="btn btn-warning" id="detailEditTrigger">
                        <i class="fas fa-edit"></i> Edit Room
                    </button>
                </div>
            `;
        } else if (entity === 'customer') {
            const c = hotelData.customers.find(item => item.id === id);
            if (!c) return;
            const imgSrc = safeImageUrl(c.image, IMAGE_URLS.customers[0]);

            titleEl.innerHTML = `<i class="fas fa-user"></i> Guest Profile`;
            bodyEl.innerHTML = `
                <div class="room-detail-container">
                    <div class="room-detail-img" style="background-image: url('${escapeHtml(imgSrc)}');">
                        <span>${escapeHtml(c.name)}</span>
                    </div>
                    <div class="detail-info">
                        <h4>${escapeHtml(c.name)} (${escapeHtml(c.id)})</h4>
                        <ul class="detail-meta-list">
                            <li><strong>Tier</strong><span>${escapeHtml(c.type.toUpperCase())}</span></li>
                            <li><strong>Status</strong><span>${escapeHtml(capitalizeWords(c.status))}</span></li>
                            <li><strong>Email</strong><span>${escapeHtml(c.email)}</span></li>
                            <li><strong>Phone</strong><span>${escapeHtml(c.phone)}</span></li>
                            <li><strong>Company</strong><span>${escapeHtml(c.company || 'N/A')}</span></li>
                            <li><strong>Address</strong><span>${escapeHtml(c.address || 'N/A')}</span></li>
                            <li><strong>Visits / Spend</strong><span>${Number(c.visits)} visits &bull; $${Number(c.totalSpent).toLocaleString()}</span></li>
                            <li><strong>Notes</strong><span>${escapeHtml(c.notes || 'None')}</span></li>
                        </ul>
                    </div>
                </div>
                <div class="action-buttons">
                    <button type="button" class="btn btn-warning" id="detailEditTrigger">
                        <i class="fas fa-edit"></i> Edit Customer
                    </button>
                </div>
            `;
        } else if (entity === 'reservation') {
            const res = hotelData.reservations.find(item => item.id === id);
            if (!res) return;

            titleEl.innerHTML = `<i class="fas fa-calendar-check"></i> Reservation ${escapeHtml(res.id)}`;
            bodyEl.innerHTML = `
                <div class="detail-info">
                    <h4>${escapeHtml(res.guestName)} &mdash; Room ${escapeHtml(res.room)}</h4>
                    <ul class="detail-meta-list">
                        <li><strong>Reservation ID</strong><span>${escapeHtml(res.id)}</span></li>
                        <li><strong>Status</strong><span>${escapeHtml(capitalizeWords(res.status))}</span></li>
                        <li><strong>Check-in</strong><span>${escapeHtml(res.checkIn)}</span></li>
                        <li><strong>Check-out</strong><span>${escapeHtml(res.checkOut)}</span></li>
                        <li><strong>Guests</strong><span>${escapeHtml(res.guests)}</span></li>
                        <li><strong>Total Amount</strong><span>$${Number(res.amount).toLocaleString()}</span></li>
                        <li><strong>Payment Method</strong><span>${escapeHtml(capitalizeWords(res.paymentMethod || 'credit-card'))}</span></li>
                        <li><strong>Special Requests</strong><span>${escapeHtml(res.specialRequests || 'None')}</span></li>
                    </ul>
                </div>
                <div class="action-buttons">
                    <button type="button" class="btn btn-warning" id="detailEditTrigger">
                        <i class="fas fa-edit"></i> Edit Reservation
                    </button>
                </div>
            `;
        } else if (entity === 'staff') {
            const s = hotelData.staff.find(item => item.id === id);
            if (!s) return;
            const imgSrc = safeImageUrl(s.image, IMAGE_URLS.staff[0]);

            titleEl.innerHTML = `<i class="fas fa-user-tie"></i> Staff Profile`;
            bodyEl.innerHTML = `
                <div class="room-detail-container">
                    <div class="room-detail-img" style="background-image: url('${escapeHtml(imgSrc)}');">
                        <span>${escapeHtml(s.name)}</span>
                    </div>
                    <div class="detail-info">
                        <h4>${escapeHtml(s.name)} (${escapeHtml(s.id)})</h4>
                        <ul class="detail-meta-list">
                            <li><strong>Position</strong><span>${escapeHtml(s.position)}</span></li>
                            <li><strong>Department</strong><span>${escapeHtml(capitalizeWords(s.department))}</span></li>
                            <li><strong>Shift</strong><span>${escapeHtml(s.shift)}</span></li>
                            <li><strong>Status</strong><span>${escapeHtml(capitalizeWords(s.status))}</span></li>
                            <li><strong>Email</strong><span>${escapeHtml(s.contact)}</span></li>
                            <li><strong>Phone</strong><span>${escapeHtml(s.phone || 'N/A')}</span></li>
                            <li><strong>Salary</strong><span>$${Number(s.salary).toLocaleString()}/month</span></li>
                            <li><strong>Hire Date</strong><span>${escapeHtml(s.hireDate)}</span></li>
                        </ul>
                    </div>
                </div>
                <div class="action-buttons">
                    <button type="button" class="btn btn-warning" id="detailEditTrigger">
                        <i class="fas fa-edit"></i> Edit Staff Member
                    </button>
                </div>
            `;
        } else if (entity === 'service') {
            const svc = hotelData.services.find(item => item.id === id);
            if (!svc) return;
            const imgSrc = safeImageUrl(svc.image, IMAGE_URLS.services[0]);

            titleEl.innerHTML = `<i class="fas fa-concierge-bell"></i> ${escapeHtml(svc.name)}`;
            bodyEl.innerHTML = `
                <div class="room-detail-container">
                    <div class="room-detail-img" style="background-image: url('${escapeHtml(imgSrc)}');">
                        <span>${escapeHtml(svc.name)}</span>
                    </div>
                    <div class="detail-info">
                        <h4>${escapeHtml(svc.name)} (${escapeHtml(svc.id)})</h4>
                        <ul class="detail-meta-list">
                            <li><strong>Department</strong><span>${escapeHtml(capitalizeWords(svc.department))}</span></li>
                            <li><strong>Availability</strong><span>${escapeHtml(svc.availability)}</span></li>
                            <li><strong>Price</strong><span>${escapeHtml(svc.price)}</span></li>
                            <li><strong>Status</strong><span>${escapeHtml(capitalizeWords(svc.status))}</span></li>
                            <li><strong>Description</strong><span>${escapeHtml(svc.description || 'No description')}</span></li>
                        </ul>
                    </div>
                </div>
                <div class="action-buttons">
                    <button type="button" class="btn btn-warning" id="detailEditTrigger">
                        <i class="fas fa-edit"></i> Edit Service
                    </button>
                </div>
            `;
        }

        const editBtn = document.getElementById('detailEditTrigger');
        if (editBtn) {
            editBtn.addEventListener('click', () => {
                modal.classList.remove('active');
                openEntityModal('edit', entity, id);
            });
        }

        modal.classList.add('active');
    }

    /* ----------------------------------------------------------------------
       Add / Edit Modal Logic
       ---------------------------------------------------------------------- */

    function openEntityModal(mode, entity, id = null) {
        modalMode = mode;
        activeEntityType = entity;

        document.querySelectorAll('.edit-form-section').forEach(section => {
            section.classList.toggle('active', section.id === `${entity}EditForm`);
        });

        const titleMap = {
            room: mode === 'add' ? 'Add New Room' : `Edit Room #${id}`,
            staff: mode === 'add' ? 'Add Staff Member' : 'Edit Staff Member',
            customer: mode === 'add' ? 'Add New Customer' : 'Edit Customer',
            service: mode === 'add' ? 'Add Hotel Service' : 'Edit Service',
            reservation: mode === 'add' ? 'New Reservation' : `Edit Reservation ${id}`
        };

        document.getElementById('editModalTitle').innerHTML =
            `<i class="fas fa-${mode === 'add' ? 'plus-circle' : 'edit'}"></i> ${escapeHtml(titleMap[entity] || 'Details')}`;

        if (entity === 'room') populateRoomForm(mode, id);
        if (entity === 'staff') populateStaffForm(mode, id);
        if (entity === 'customer') populateCustomerForm(mode, id);
        if (entity === 'service') populateServiceForm(mode, id);
        if (entity === 'reservation') populateReservationForm(mode, id);

        document.getElementById('editModal').classList.add('active');
    }

    function populateRoomForm(mode, id) {
        if (mode === 'add') {
            const nextRoomNum = hotelData.rooms.length > 0
                ? Math.max(...hotelData.rooms.map(r => r.id)) + 1
                : 101;
            document.getElementById('editRoomId').value = '';
            document.getElementById('editRoomNumber').value = nextRoomNum;
            document.getElementById('editRoomType').value = 'standard';
            document.getElementById('editBedType').value = 'Queen';
            document.getElementById('editMaxGuests').value = '2';
            document.getElementById('editRoomRate').value = 120;
            document.getElementById('editRoomSize').value = '250 sq ft';
            document.getElementById('editRoomStatus').value = 'available';
            document.getElementById('editAmenities').value = 'WiFi, TV, AC';
            document.getElementById('editRoomImage').value = IMAGE_URLS.rooms.standard[0];
            return;
        }

        const room = hotelData.rooms.find(r => r.id === Number(id));
        if (!room) return;
        document.getElementById('editRoomId').value = room.id;
        document.getElementById('editRoomNumber').value = room.id;
        document.getElementById('editRoomType').value = room.type;
        document.getElementById('editBedType').value = room.bed;
        document.getElementById('editMaxGuests').value = String(room.maxGuests);
        document.getElementById('editRoomRate').value = room.rate;
        document.getElementById('editRoomSize').value = room.size;
        document.getElementById('editRoomStatus').value = room.status;
        document.getElementById('editAmenities').value = room.amenities;
        document.getElementById('editRoomImage').value = room.image || '';
    }

    function populateStaffForm(mode, id) {
        if (mode === 'add') {
            document.getElementById('editStaffId').value = '';
            document.getElementById('editStaffName').value = '';
            document.getElementById('editStaffPosition').value = '';
            document.getElementById('editStaffDepartment').value = 'front-desk';
            document.getElementById('editStaffShift').value = 'day';
            document.getElementById('editStaffEmail').value = '';
            document.getElementById('editStaffPhone').value = '';
            document.getElementById('editStaffSalary').value = 3200;
            document.getElementById('editStaffHireDate').value = formatIsoDate(new Date());
            document.getElementById('editStaffStatus').value = 'active';
            document.getElementById('editStaffImage').value = IMAGE_URLS.staff[hotelData.staff.length % IMAGE_URLS.staff.length];
            return;
        }

        const s = hotelData.staff.find(item => item.id === id);
        if (!s) return;
        document.getElementById('editStaffId').value = s.id;
        document.getElementById('editStaffName').value = s.name;
        document.getElementById('editStaffPosition').value = s.position;
        document.getElementById('editStaffDepartment').value = s.department;
        document.getElementById('editStaffShift').value = s.shift.split(' ')[0].toLowerCase();
        document.getElementById('editStaffEmail').value = s.contact;
        document.getElementById('editStaffPhone').value = s.phone || '';
        document.getElementById('editStaffSalary').value = s.salary;
        document.getElementById('editStaffHireDate').value = s.hireDate;
        document.getElementById('editStaffStatus').value = s.status;
        document.getElementById('editStaffImage').value = s.image || '';
    }

    function populateCustomerForm(mode, id) {
        if (mode === 'add') {
            document.getElementById('editCustomerId').value = '';
            document.getElementById('editCustomerName').value = '';
            document.getElementById('editCustomerEmail').value = '';
            document.getElementById('editCustomerPhone').value = '';
            document.getElementById('editCustomerType').value = 'regular';
            document.getElementById('editCustomerAddress').value = '';
            document.getElementById('editCustomerCompany').value = '';
            document.getElementById('editCustomerVisits').value = 1;
            document.getElementById('editCustomerTotalSpent').value = 0;
            document.getElementById('editCustomerStatus').value = 'active';
            document.getElementById('editCustomerImage').value = IMAGE_URLS.customers[hotelData.customers.length % IMAGE_URLS.customers.length];
            document.getElementById('editCustomerNotes').value = '';
            return;
        }

        const c = hotelData.customers.find(item => item.id === id);
        if (!c) return;
        document.getElementById('editCustomerId').value = c.id;
        document.getElementById('editCustomerName').value = c.name;
        document.getElementById('editCustomerEmail').value = c.email;
        document.getElementById('editCustomerPhone').value = c.phone;
        document.getElementById('editCustomerType').value = c.type;
        document.getElementById('editCustomerAddress').value = c.address || '';
        document.getElementById('editCustomerCompany').value = c.company || '';
        document.getElementById('editCustomerVisits').value = c.visits;
        document.getElementById('editCustomerTotalSpent').value = c.totalSpent;
        document.getElementById('editCustomerStatus').value = c.status;
        document.getElementById('editCustomerImage').value = c.image || '';
        document.getElementById('editCustomerNotes').value = c.notes || '';
    }

    function populateServiceForm(mode, id) {
        if (mode === 'add') {
            document.getElementById('editServiceId').value = '';
            document.getElementById('editServiceName').value = '';
            document.getElementById('editServiceDepartment').value = 'restaurant';
            document.getElementById('editServiceAvailability').value = '9 AM - 9 PM';
            document.getElementById('editServicePrice').value = '$50';
            document.getElementById('editServiceStatus').value = 'active';
            document.getElementById('editServiceDescription').value = '';
            document.getElementById('editServiceImage').value = IMAGE_URLS.services[hotelData.services.length % IMAGE_URLS.services.length];
            return;
        }

        const svc = hotelData.services.find(item => item.id === id);
        if (!svc) return;
        document.getElementById('editServiceId').value = svc.id;
        document.getElementById('editServiceName').value = svc.name;
        document.getElementById('editServiceDepartment').value = svc.department;
        document.getElementById('editServiceAvailability').value = svc.availability;
        document.getElementById('editServicePrice').value = svc.price;
        document.getElementById('editServiceStatus').value = svc.status;
        document.getElementById('editServiceDescription').value = svc.description || '';
        document.getElementById('editServiceImage').value = svc.image || '';
    }

    function populateReservationForm(mode, id) {
        if (mode === 'add') {
            const today = new Date();
            const tomorrow = new Date(today);
            tomorrow.setDate(tomorrow.getDate() + 1);
            const firstAvailable = hotelData.rooms.find(r => r.status === 'available');

            document.getElementById('editReservationId').value = '';
            document.getElementById('editReservationGuest').value = '';
            document.getElementById('editReservationRoom').value = firstAvailable ? String(firstAvailable.id) : '101';
            document.getElementById('editReservationCheckIn').value = formatIsoDate(today);
            document.getElementById('editReservationCheckOut').value = formatIsoDate(tomorrow);
            document.getElementById('editReservationGuests').value = '2';
            document.getElementById('editReservationAmount').value = firstAvailable ? firstAvailable.rate : 120;
            document.getElementById('editReservationStatus').value = 'confirmed';
            document.getElementById('editReservationPaymentMethod').value = 'credit-card';
            document.getElementById('editReservationSpecialRequests').value = '';
            return;
        }

        const res = hotelData.reservations.find(item => item.id === id);
        if (!res) return;
        document.getElementById('editReservationId').value = res.id;
        document.getElementById('editReservationGuest').value = res.guestName;
        document.getElementById('editReservationRoom').value = res.room;
        document.getElementById('editReservationCheckIn').value = res.checkIn;
        document.getElementById('editReservationCheckOut').value = res.checkOut;
        document.getElementById('editReservationGuests').value = String(res.guests);
        document.getElementById('editReservationAmount').value = res.amount;
        document.getElementById('editReservationStatus').value = res.status;
        document.getElementById('editReservationPaymentMethod').value = res.paymentMethod || 'credit-card';
        document.getElementById('editReservationSpecialRequests').value = res.specialRequests || '';
    }

    /* ----------------------------------------------------------------------
       Save Handlers
       ---------------------------------------------------------------------- */

    function handleSaveRoom(e) {
        e.preventDefault();
        const originalId = parseInt(document.getElementById('editRoomId').value, 10);
        const roomNumber = parseInt(document.getElementById('editRoomNumber').value, 10);
        const roomType = document.getElementById('editRoomType').value;
        const bed = document.getElementById('editBedType').value;
        const maxGuests = parseInt(document.getElementById('editMaxGuests').value, 10);
        const rate = parseInt(document.getElementById('editRoomRate').value, 10);
        const size = document.getElementById('editRoomSize').value.trim();
        const status = document.getElementById('editRoomStatus').value;
        const amenities = document.getElementById('editAmenities').value.trim();
        const image = document.getElementById('editRoomImage').value.trim() || IMAGE_URLS.rooms[roomType][0];

        const duplicate = hotelData.rooms.find(r => r.id === roomNumber && (modalMode === 'add' || r.id !== originalId));
        if (duplicate) {
            showToast(`Room #${roomNumber} already exists. Please use a different room number.`, 'error');
            return;
        }

        const payload = { id: roomNumber, type: roomType, bed, maxGuests, rate, size, status, amenities, image };

        if (modalMode === 'add') {
            hotelData.rooms.push(payload);
            hotelData.rooms.sort((a, b) => a.id - b.id);
            showToast(`Room #${roomNumber} added successfully.`, 'success');
        } else {
            const idx = hotelData.rooms.findIndex(r => r.id === originalId);
            if (idx !== -1) {
                hotelData.rooms[idx] = payload;
                showToast(`Room #${roomNumber} updated successfully.`, 'success');
            }
        }

        saveState();
        refreshEntityViews('room');
        closeAllModals();
    }

    function handleSaveStaff(e) {
        e.preventDefault();
        const id = document.getElementById('editStaffId').value;
        const shiftMap = {
            morning: 'Morning (7 AM - 3 PM)',
            day: 'Day (9 AM - 5 PM)',
            evening: 'Evening (3 PM - 11 PM)',
            night: 'Night (11 PM - 7 AM)',
            flexible: 'Flexible'
        };
        const shiftKey = document.getElementById('editStaffShift').value;
        const name = document.getElementById('editStaffName').value.trim();

        const payload = {
            id: modalMode === 'add' ? generateNextId(hotelData.staff, 'EMP') : id,
            name,
            position: document.getElementById('editStaffPosition').value.trim(),
            department: document.getElementById('editStaffDepartment').value,
            shift: shiftMap[shiftKey] || 'Day (9 AM - 5 PM)',
            contact: document.getElementById('editStaffEmail').value.trim(),
            phone: document.getElementById('editStaffPhone').value.trim(),
            salary: parseInt(document.getElementById('editStaffSalary').value, 10),
            hireDate: document.getElementById('editStaffHireDate').value,
            status: document.getElementById('editStaffStatus').value,
            image: document.getElementById('editStaffImage').value.trim() || IMAGE_URLS.staff[0]
        };

        if (modalMode === 'add') {
            hotelData.staff.push(payload);
            showToast(`Staff member ${name} added successfully.`, 'success');
        } else {
            const idx = hotelData.staff.findIndex(s => s.id === id);
            if (idx !== -1) {
                hotelData.staff[idx] = payload;
                showToast(`Staff member ${name} updated successfully.`, 'success');
            }
        }

        saveState();
        refreshEntityViews('staff');
        closeAllModals();
    }

    function handleSaveCustomer(e) {
        e.preventDefault();
        const id = document.getElementById('editCustomerId').value;
        const name = document.getElementById('editCustomerName').value.trim();

        const payload = {
            id: modalMode === 'add' ? generateNextId(hotelData.customers, 'CUST') : id,
            name,
            email: document.getElementById('editCustomerEmail').value.trim(),
            phone: document.getElementById('editCustomerPhone').value.trim(),
            type: document.getElementById('editCustomerType').value,
            address: document.getElementById('editCustomerAddress').value.trim(),
            company: document.getElementById('editCustomerCompany').value.trim(),
            visits: parseInt(document.getElementById('editCustomerVisits').value, 10),
            totalSpent: parseInt(document.getElementById('editCustomerTotalSpent').value, 10),
            status: document.getElementById('editCustomerStatus').value,
            image: document.getElementById('editCustomerImage').value.trim() || IMAGE_URLS.customers[0],
            notes: document.getElementById('editCustomerNotes').value.trim()
        };

        if (modalMode === 'add') {
            hotelData.customers.push(payload);
            showToast(`Customer ${name} added successfully.`, 'success');
        } else {
            const idx = hotelData.customers.findIndex(c => c.id === id);
            if (idx !== -1) {
                hotelData.customers[idx] = payload;
                showToast(`Customer ${name} updated successfully.`, 'success');
            }
        }

        saveState();
        refreshEntityViews('customer');
        closeAllModals();
    }

    function handleSaveService(e) {
        e.preventDefault();
        const id = document.getElementById('editServiceId').value;
        const name = document.getElementById('editServiceName').value.trim();

        const payload = {
            id: modalMode === 'add' ? generateNextId(hotelData.services, 'SVC') : id,
            name,
            department: document.getElementById('editServiceDepartment').value,
            availability: document.getElementById('editServiceAvailability').value.trim(),
            price: document.getElementById('editServicePrice').value.trim(),
            status: document.getElementById('editServiceStatus').value,
            description: document.getElementById('editServiceDescription').value.trim(),
            image: document.getElementById('editServiceImage').value.trim() || IMAGE_URLS.services[0]
        };

        if (modalMode === 'add') {
            hotelData.services.push(payload);
            showToast(`Service "${name}" added successfully.`, 'success');
        } else {
            const idx = hotelData.services.findIndex(s => s.id === id);
            if (idx !== -1) {
                hotelData.services[idx] = payload;
                showToast(`Service "${name}" updated successfully.`, 'success');
            }
        }

        saveState();
        refreshEntityViews('service');
        closeAllModals();
    }

    function handleSaveReservation(e) {
        e.preventDefault();
        const id = document.getElementById('editReservationId').value;
        const checkIn = document.getElementById('editReservationCheckIn').value;
        const checkOut = document.getElementById('editReservationCheckOut').value;

        if (new Date(checkOut) <= new Date(checkIn)) {
            showToast('Check-out date must be after check-in date.', 'error');
            return;
        }

        const resId = modalMode === 'add' ? generateNextId(hotelData.reservations, 'RES') : id;
        const payload = {
            id: resId,
            guestName: document.getElementById('editReservationGuest').value.trim(),
            room: document.getElementById('editReservationRoom').value.trim(),
            checkIn,
            checkOut,
            guests: parseInt(document.getElementById('editReservationGuests').value, 10),
            amount: parseInt(document.getElementById('editReservationAmount').value, 10),
            status: document.getElementById('editReservationStatus').value,
            paymentMethod: document.getElementById('editReservationPaymentMethod').value,
            specialRequests: document.getElementById('editReservationSpecialRequests').value.trim()
        };

        if (modalMode === 'add') {
            hotelData.reservations.unshift(payload);
            showToast(`Reservation ${resId} created successfully.`, 'success');
        } else {
            const idx = hotelData.reservations.findIndex(r => r.id === id);
            if (idx !== -1) {
                hotelData.reservations[idx] = payload;
                showToast(`Reservation ${resId} updated successfully.`, 'success');
            }
        }

        syncRoomStatusFromReservation(payload);
        saveState();
        refreshEntityViews('reservation');
        refreshEntityViews('room');
        closeAllModals();
    }

    function syncRoomStatusFromReservation(reservation) {
        const room = hotelData.rooms.find(r => String(r.id) === String(reservation.room));
        if (!room) return;
        if (reservation.status === 'checked-in') room.status = 'occupied';
        else if (reservation.status === 'confirmed') room.status = 'reserved';
        else if (reservation.status === 'checked-out' || reservation.status === 'cancelled') room.status = 'available';
    }

    /* ----------------------------------------------------------------------
       Delete & Quick Status Actions
       ---------------------------------------------------------------------- */

    function requestDelete(entity, id) {
        let label = `${entity} ${id}`;
        if (entity === 'room') label = `Room #${id}`;
        if (entity === 'customer') {
            const item = hotelData.customers.find(c => c.id === id);
            if (item) label = item.name;
        }
        if (entity === 'staff') {
            const item = hotelData.staff.find(s => s.id === id);
            if (item) label = item.name;
        }
        if (entity === 'service') {
            const item = hotelData.services.find(s => s.id === id);
            if (item) label = item.name;
        }

        openConfirmModal({
            title: 'Confirm Deletion',
            message: `Are you sure you want to delete ${label}? This action cannot be undone.`,
            okLabel: 'Delete',
            okClass: 'btn-danger',
            onConfirm: () => {
                if (entity === 'room') {
                    hotelData.rooms = hotelData.rooms.filter(r => r.id !== Number(id));
                } else if (entity === 'customer') {
                    hotelData.customers = hotelData.customers.filter(c => c.id !== id);
                } else if (entity === 'reservation') {
                    hotelData.reservations = hotelData.reservations.filter(r => r.id !== id);
                } else if (entity === 'staff') {
                    hotelData.staff = hotelData.staff.filter(s => s.id !== id);
                } else if (entity === 'service') {
                    hotelData.services = hotelData.services.filter(s => s.id !== id);
                }
                saveState();
                refreshEntityViews(entity);
                showToast(`${label} deleted successfully.`, 'success');
            }
        });
    }

    function updateReservationQuickStatus(id, newStatus) {
        const reservation = hotelData.reservations.find(r => r.id === id);
        if (!reservation) return;

        reservation.status = newStatus;
        syncRoomStatusFromReservation(reservation);
        saveState();
        refreshEntityViews('reservation');
        refreshEntityViews('room');
        showToast(
            `Reservation ${id} marked as ${capitalizeWords(newStatus)}.`,
            'success'
        );
    }

    /* ----------------------------------------------------------------------
       Dashboard Booking Form Submission
       ---------------------------------------------------------------------- */

    function handleBookingSubmit(e) {
        e.preventDefault();

        const guestName = document.getElementById('guestName').value.trim();
        const guestEmail = document.getElementById('guestEmail').value.trim();
        const roomType = document.getElementById('roomType').value;
        const checkIn = document.getElementById('checkin').value;
        const checkOut = document.getElementById('checkout').value;
        const guests = parseInt(document.getElementById('guests').value, 10);
        const specialRequests = document.getElementById('specialRequests').value.trim();

        const nights = Math.round((new Date(checkOut) - new Date(checkIn)) / (1000 * 60 * 60 * 24));
        if (!Number.isFinite(nights) || nights <= 0) {
            showToast('Check-out date must be at least 1 night after check-in.', 'error');
            return;
        }

        const availableRoom = hotelData.rooms.find(r => r.type === roomType && r.status === 'available');
        if (!availableRoom) {
            showToast(`No ${ROOM_LABELS[roomType] || roomType} rooms are currently available. Please choose another tier.`, 'warning');
            return;
        }

        const amount = (ROOM_RATES[roomType] || availableRoom.rate) * nights;
        const newId = generateNextId(hotelData.reservations, 'RES');

        hotelData.reservations.unshift({
            id: newId,
            guestName,
            room: String(availableRoom.id),
            checkIn,
            checkOut,
            guests,
            amount,
            status: 'confirmed',
            paymentMethod: 'credit-card',
            specialRequests
        });

        availableRoom.status = 'reserved';

        // Register or update guest record automatically
        const existingCustomer = hotelData.customers.find(
            c => c.email.toLowerCase() === guestEmail.toLowerCase() || c.name.toLowerCase() === guestName.toLowerCase()
        );
        if (existingCustomer) {
            existingCustomer.visits += 1;
            existingCustomer.totalSpent += amount;
        } else {
            hotelData.customers.push({
                id: generateNextId(hotelData.customers, 'CUST'),
                name: guestName,
                email: guestEmail,
                phone: '+1 (212) 555-0199',
                type: amount >= 1000 ? 'vip' : 'regular',
                visits: 1,
                totalSpent: amount,
                status: 'active',
                image: IMAGE_URLS.customers[hotelData.customers.length % IMAGE_URLS.customers.length],
                address: 'Manhattan, New York',
                company: '',
                notes: specialRequests
            });
        }

        saveState();
        refreshEntityViews('room');
        refreshEntityViews('reservation');
        refreshEntityViews('customer');

        showToast(`Booking confirmed! ${newId} assigned to Room #${availableRoom.id}.`, 'success');

        // Reset form cleanly
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        document.getElementById('bookingForm').reset();
        document.getElementById('checkin').value = formatIsoDate(today);
        document.getElementById('checkout').value = formatIsoDate(tomorrow);
        document.getElementById('guests').value = '2';
        updateBookingPreview();
    }

    /* ----------------------------------------------------------------------
       Event Wiring & Initialization
       ---------------------------------------------------------------------- */

    function setupEventListeners() {
        // Enter / Logout / Reset
        document.getElementById('enterSystemBtn').addEventListener('click', () => {
            document.getElementById('frontPage').classList.add('hidden');
            document.getElementById('managementSystem').classList.add('active');
            updateDashboardStats();
        });

        document.getElementById('logoutBtn').addEventListener('click', () => {
            openConfirmModal({
                title: 'Logout Confirmation',
                message: 'Are you sure you want to return to the Grand Plaza welcome screen?',
                okLabel: 'Logout',
                okClass: 'btn-danger',
                onConfirm: () => {
                    document.getElementById('managementSystem').classList.remove('active');
                    document.getElementById('frontPage').classList.remove('hidden');
                    showToast('Logged out successfully.', 'warning');
                }
            });
        });

        document.getElementById('resetDataBtn').addEventListener('click', () => {
            openConfirmModal({
                title: 'Reset Demo Data',
                message: 'Restore all rooms, guests, reservations, staff, and services to the original sample dataset?',
                okLabel: 'Reset Data',
                okClass: 'btn-warning',
                onConfirm: () => {
                    hotelData = createSeedData();
                    saveState();
                    renderAll();
                    showToast('Sample data restored successfully.', 'info');
                }
            });
        });

        // Mobile navigation toggle
        document.getElementById('mobileMenuBtn').addEventListener('click', () => {
            document.getElementById('navLinks').classList.toggle('open');
            document.getElementById('navRightActions').classList.toggle('open');
        });

        // Navigation links (header nav & footer links)
        document.querySelectorAll('.nav-link, .footer-nav-link').forEach(link => {
            link.addEventListener('click', e => {
                e.preventDefault();
                switchSection(link.dataset.section);
                window.scrollTo({ top: 0, behavior: 'smooth' });
            });
        });

        // Booking form & live preview
        document.getElementById('bookingForm').addEventListener('submit', handleBookingSubmit);
        ['checkin', 'checkout', 'roomType'].forEach(id => {
            document.getElementById(id).addEventListener('change', updateBookingPreview);
        });

        // Room status cards delegation
        document.getElementById('roomStatusList').addEventListener('click', e => {
            const card = e.target.closest('.room-item');
            if (card) openDetailsModal('room', Number(card.dataset.roomId));
        });

        // VIP customer cards delegation
        document.getElementById('vipCustomers').addEventListener('click', e => {
            const card = e.target.closest('.customer-card');
            if (card) openDetailsModal('customer', card.dataset.customerId);
        });

        // Table action button delegation across all tables
        document.querySelector('main').addEventListener('click', e => {
            const btn = e.target.closest('button[data-action]');
            if (!btn) return;
            const { action, entity, id } = btn.dataset;
            if (action === 'view') openDetailsModal(entity, id);
            else if (action === 'edit') openEntityModal('edit', entity, id);
            else if (action === 'delete') requestDelete(entity, id);
            else if (action === 'checkin') updateReservationQuickStatus(id, 'checked-in');
            else if (action === 'checkout') updateReservationQuickStatus(id, 'checked-out');
        });

        // Add buttons
        document.getElementById('addRoomBtn').addEventListener('click', () => openEntityModal('add', 'room'));
        document.getElementById('addCustomerBtn').addEventListener('click', () => openEntityModal('add', 'customer'));
        document.getElementById('addStaffBtn').addEventListener('click', () => openEntityModal('add', 'staff'));
        document.getElementById('addServiceBtn').addEventListener('click', () => openEntityModal('add', 'service'));
        document.getElementById('newReservationBtn').addEventListener('click', () => openEntityModal('add', 'reservation'));

        // Modal form submissions
        document.getElementById('editRoomForm').addEventListener('submit', handleSaveRoom);
        document.getElementById('editStaffForm').addEventListener('submit', handleSaveStaff);
        document.getElementById('editCustomerForm').addEventListener('submit', handleSaveCustomer);
        document.getElementById('editServiceForm').addEventListener('submit', handleSaveService);
        document.getElementById('editReservationForm').addEventListener('submit', handleSaveReservation);

        // Modal close & confirm controls
        document.querySelectorAll('.close-modal, .modal-cancel-btn').forEach(btn => {
            btn.addEventListener('click', closeAllModals);
        });

        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', e => {
                if (e.target === modal) closeAllModals();
            });
        });

        document.getElementById('confirmCancelBtn').addEventListener('click', closeAllModals);
        document.getElementById('confirmOkBtn').addEventListener('click', () => {
            const action = pendingConfirmAction;
            closeAllModals();
            if (typeof action === 'function') action();
        });

        document.addEventListener('keydown', e => {
            if (e.key === 'Escape') closeAllModals();
        });

        // Search & Filter controls
        document.getElementById('roomSearch').addEventListener('input', filterRooms);
        document.getElementById('roomTypeFilter').addEventListener('change', filterRooms);
        document.getElementById('roomStatusFilter').addEventListener('change', filterRooms);

        document.getElementById('customerSearch').addEventListener('input', filterCustomers);
        document.getElementById('customerTypeFilter').addEventListener('change', filterCustomers);
        document.getElementById('customerStatusFilter').addEventListener('change', filterCustomers);

        document.getElementById('reservationSearch').addEventListener('input', filterReservations);
        document.getElementById('reservationStatusFilter').addEventListener('change', filterReservations);
        document.getElementById('reservationDateFilter').addEventListener('change', filterReservations);

        document.getElementById('staffSearch').addEventListener('input', filterStaff);
        document.getElementById('staffDeptFilter').addEventListener('change', filterStaff);
        document.getElementById('staffStatusFilter').addEventListener('change', filterStaff);

        // Reports controls
        document.getElementById('reportType').addEventListener('change', renderReportsSection);
        document.getElementById('reportPeriod').addEventListener('change', function () {
            const customRange = document.getElementById('customDateRange');
            customRange.hidden = this.value !== 'custom';
            renderReportsSection();
        });
        document.getElementById('reportStartDate').addEventListener('change', renderReportsSection);
        document.getElementById('reportEndDate').addEventListener('change', renderReportsSection);
        document.getElementById('exportReportBtn').addEventListener('click', exportReportsCsv);

        // Re-render canvas charts cleanly on window resize
        global.addEventListener('resize', () => {
            if (document.getElementById('reports').classList.contains('active')) {
                renderReportsSection();
            }
        });
    }

    function renderAll() {
        updateDashboardStats();
        renderRoomStatus();
        renderRoomsTable();
        renderVIPCustomers();
        renderCustomersTable();
        renderReservationsTable();
        renderStaffTable();
        renderServicesTable();
        renderReportsSection();
        updateBookingPreview();
    }

    document.addEventListener('DOMContentLoaded', () => {
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        document.getElementById('checkin').value = formatIsoDate(today);
        document.getElementById('checkout').value = formatIsoDate(tomorrow);
        document.getElementById('currentYear').textContent = String(today.getFullYear());

        renderAll();
        setupEventListeners();
    });
})(window);
