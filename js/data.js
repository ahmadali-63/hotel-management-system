/* ==========================================================================
   Grand Plaza Hotel - Seed Data & Constants
   ========================================================================== */

(function (global) {
    'use strict';

    const IMAGE_URLS = {
        rooms: {
            standard: [
                'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80',
                'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80'
            ],
            deluxe: [
                'https://images.unsplash.com/photo-1566665797739-1674de7a421a?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80',
                'https://images.unsplash.com/photo-1590490360182-c33d57733427?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80'
            ],
            suite: [
                'https://images.unsplash.com/photo-1611892440504-42a792e24d32?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80',
                'https://images.unsplash.com/photo-1568495248636-6432b97bd949?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80'
            ],
            presidential: [
                'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80',
                'https://images.unsplash.com/photo-1584132967334-10e028bd69f7?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80'
            ]
        },
        staff: [
            'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80',
            'https://images.unsplash.com/photo-1494790108755-2616b612b786?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80',
            'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80',
            'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80',
            'https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80',
            'https://images.unsplash.com/photo-1544005313-94ddf0286df2?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80',
            'https://images.unsplash.com/photo-1552058544-f2b08422138a?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80',
            'https://images.unsplash.com/photo-1544725176-7c40e5a71c5e?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80'
        ],
        customers: [
            'https://images.unsplash.com/photo-1504593811423-6dd665756598?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80',
            'https://images.unsplash.com/photo-1499952127939-9bbf5af6c51c?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80',
            'https://images.unsplash.com/photo-1508214893118-1d3f2c4b127a?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80',
            'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80',
            'https://images.unsplash.com/photo-1534528741775-53994a69daeb?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80',
            'https://images.unsplash.com/photo-1517841905240-472988babdf9?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80',
            'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80',
            'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80'
        ],
        services: [
            'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80',
            'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80',
            'https://images.unsplash.com/photo-1540555700478-4be289fbecef?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80',
            'https://images.unsplash.com/photo-1554679665-f5537f187268?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80',
            'https://images.unsplash.com/photo-1582735689369-4fe89db7114c?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80',
            'https://images.unsplash.com/photo-1497366754035-f200968a6e72?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80'
        ]
    };

    const ROOM_RATES = {
        standard: 120,
        deluxe: 180,
        suite: 280,
        presidential: 450
    };

    const ROOM_LABELS = {
        standard: 'Standard Room',
        deluxe: 'Deluxe Room',
        suite: 'Executive Suite',
        presidential: 'Presidential Suite'
    };

    function offsetIsoDate(daysOffset) {
        const d = new Date();
        d.setDate(d.getDate() + daysOffset);
        return d.toISOString().split('T')[0];
    }

    function createSeedData() {
        return {
            rooms: [
                { id: 101, type: 'standard', bed: 'Queen', amenities: 'WiFi, TV, AC', rate: 120, status: 'available', size: '250 sq ft', maxGuests: 2, image: IMAGE_URLS.rooms.standard[0] },
                { id: 102, type: 'deluxe', bed: 'King', amenities: 'WiFi, TV, AC, Minibar', rate: 180, status: 'occupied', size: '350 sq ft', maxGuests: 3, image: IMAGE_URLS.rooms.deluxe[0] },
                { id: 103, type: 'standard', bed: 'Double', amenities: 'WiFi, TV, AC', rate: 120, status: 'available', size: '250 sq ft', maxGuests: 2, image: IMAGE_URLS.rooms.standard[1] },
                { id: 104, type: 'suite', bed: 'King + Sofa', amenities: 'WiFi, TV, AC, Kitchenette', rate: 280, status: 'reserved', size: '500 sq ft', maxGuests: 4, image: IMAGE_URLS.rooms.suite[0] },
                { id: 105, type: 'deluxe', bed: 'King', amenities: 'WiFi, TV, AC, Minibar', rate: 180, status: 'maintenance', size: '350 sq ft', maxGuests: 3, image: IMAGE_URLS.rooms.deluxe[1] },
                { id: 201, type: 'presidential', bed: 'King x2', amenities: 'WiFi, TV, AC, Jacuzzi', rate: 450, status: 'occupied', size: '800 sq ft', maxGuests: 4, image: IMAGE_URLS.rooms.presidential[0] },
                { id: 202, type: 'suite', bed: 'King + Sofa', amenities: 'WiFi, TV, AC, Kitchenette', rate: 280, status: 'available', size: '500 sq ft', maxGuests: 4, image: IMAGE_URLS.rooms.suite[1] },
                { id: 203, type: 'deluxe', bed: 'King', amenities: 'WiFi, TV, AC, Minibar', rate: 180, status: 'available', size: '350 sq ft', maxGuests: 3, image: IMAGE_URLS.rooms.deluxe[0] },
                { id: 204, type: 'standard', bed: 'Queen', amenities: 'WiFi, TV, AC', rate: 120, status: 'occupied', size: '250 sq ft', maxGuests: 2, image: IMAGE_URLS.rooms.standard[0] },
                { id: 301, type: 'suite', bed: 'King + Sofa', amenities: 'WiFi, TV, AC, Kitchenette', rate: 280, status: 'reserved', size: '500 sq ft', maxGuests: 4, image: IMAGE_URLS.rooms.suite[0] },
                { id: 302, type: 'deluxe', bed: 'King', amenities: 'WiFi, TV, AC, Minibar', rate: 180, status: 'available', size: '350 sq ft', maxGuests: 3, image: IMAGE_URLS.rooms.deluxe[1] },
                { id: 303, type: 'standard', bed: 'Double', amenities: 'WiFi, TV, AC', rate: 120, status: 'maintenance', size: '250 sq ft', maxGuests: 2, image: IMAGE_URLS.rooms.standard[1] },
                { id: 304, type: 'presidential', bed: 'King x2', amenities: 'WiFi, TV, AC, Jacuzzi', rate: 450, status: 'occupied', size: '800 sq ft', maxGuests: 4, image: IMAGE_URLS.rooms.presidential[1] }
            ],
            customers: [
                { id: 'CUST-001', name: 'John Smith', email: 'john.smith@email.com', phone: '+1 (212) 555-0123', type: 'vip', visits: 15, totalSpent: 12500, status: 'active', image: IMAGE_URLS.customers[0], address: '123 Park Ave, New York', company: 'Smith Corp', notes: 'Prefers high floor, non-smoking' },
                { id: 'CUST-002', name: 'Emma Johnson', email: 'emma.j@email.com', phone: '+1 (212) 555-0124', type: 'corporate', visits: 8, totalSpent: 8200, status: 'active', image: IMAGE_URLS.customers[1], address: '456 Madison Ave, New York', company: 'Johnson Enterprises', notes: 'Frequent business traveler' },
                { id: 'CUST-003', name: 'Michael Brown', email: 'michael.b@email.com', phone: '+1 (212) 555-0125', type: 'vip', visits: 22, totalSpent: 18500, status: 'active', image: IMAGE_URLS.customers[2], address: '789 5th Ave, New York', company: 'Brown Holdings', notes: 'VIP - Diamond member' },
                { id: 'CUST-004', name: 'Sarah Williams', email: 'sarah.w@email.com', phone: '+1 (212) 555-0126', type: 'regular', visits: 3, totalSpent: 2400, status: 'active', image: IMAGE_URLS.customers[3], address: '321 Lexington Ave, New York', company: '', notes: 'Honeymoon stay - anniversary next visit' },
                { id: 'CUST-005', name: 'David Miller', email: 'david.m@email.com', phone: '+1 (212) 555-0127', type: 'corporate', visits: 12, totalSpent: 10500, status: 'active', image: IMAGE_URLS.customers[4], address: '654 Broadway, New York', company: 'Miller Tech', notes: 'Technical conferences' },
                { id: 'CUST-006', name: 'Lisa Davis', email: 'lisa.d@email.com', phone: '+1 (212) 555-0128', type: 'vip', visits: 18, totalSpent: 15200, status: 'active', image: IMAGE_URLS.customers[5], address: '987 Wall Street, New York', company: 'Davis Financial', notes: 'Prefers suite with city view' },
                { id: 'CUST-007', name: 'Robert Wilson', email: 'robert.w@email.com', phone: '+1 (212) 555-0129', type: 'regular', visits: 5, totalSpent: 3200, status: 'inactive', image: IMAGE_URLS.customers[6], address: '147 3rd Ave, New York', company: '', notes: 'Last visit 6 months ago' },
                { id: 'CUST-008', name: 'Maria Garcia', email: 'maria.g@email.com', phone: '+1 (212) 555-0130', type: 'corporate', visits: 9, totalSpent: 7600, status: 'active', image: IMAGE_URLS.customers[7], address: '258 Park Ave South, New York', company: 'Garcia Media', notes: 'Media executive - requires early check-in' }
            ],
            reservations: [
                { id: 'RES-001', guestName: 'John Smith', room: '201', checkIn: offsetIsoDate(-1), checkOut: offsetIsoDate(4), guests: 2, amount: 2250, status: 'checked-in', paymentMethod: 'credit-card', specialRequests: 'High floor, non-smoking room' },
                { id: 'RES-002', guestName: 'Emma Johnson', room: '104', checkIn: offsetIsoDate(1), checkOut: offsetIsoDate(5), guests: 1, amount: 1120, status: 'confirmed', paymentMethod: 'corporate-account', specialRequests: 'Business center access needed' },
                { id: 'RES-003', guestName: 'Michael Brown', room: '301', checkIn: offsetIsoDate(2), checkOut: offsetIsoDate(7), guests: 2, amount: 1400, status: 'confirmed', paymentMethod: 'credit-card', specialRequests: 'Airport pickup required' },
                { id: 'RES-004', guestName: 'Sarah Williams', room: '102', checkIn: offsetIsoDate(-7), checkOut: offsetIsoDate(-1), guests: 2, amount: 1080, status: 'checked-out', paymentMethod: 'credit-card', specialRequests: 'Honeymoon decorations' },
                { id: 'RES-005', guestName: 'David Miller', room: '204', checkIn: offsetIsoDate(-2), checkOut: offsetIsoDate(2), guests: 1, amount: 480, status: 'checked-in', paymentMethod: 'corporate-account', specialRequests: 'Quiet room, away from elevator' },
                { id: 'RES-006', guestName: 'Lisa Davis', room: '202', checkIn: offsetIsoDate(5), checkOut: offsetIsoDate(10), guests: 2, amount: 1400, status: 'confirmed', paymentMethod: 'credit-card', specialRequests: 'Suite with city view' },
                { id: 'RES-007', guestName: 'Robert Wilson', room: '103', checkIn: offsetIsoDate(-10), checkOut: offsetIsoDate(-3), guests: 2, amount: 840, status: 'checked-out', paymentMethod: 'credit-card', specialRequests: 'Late checkout if possible' },
                { id: 'RES-008', guestName: 'Maria Garcia', room: '203', checkIn: offsetIsoDate(3), checkOut: offsetIsoDate(9), guests: 1, amount: 1080, status: 'confirmed', paymentMethod: 'corporate-account', specialRequests: 'Early check-in at 10 AM' }
            ],
            staff: [
                { id: 'EMP-001', name: 'John Doe', position: 'Manager', department: 'management', contact: 'john.doe@hotel.com', shift: 'Day (9 AM - 5 PM)', status: 'active', salary: 4500, hireDate: '2020-01-15', image: IMAGE_URLS.staff[0], phone: '+1 (212) 555-0101' },
                { id: 'EMP-002', name: 'Jane Smith', position: 'Receptionist', department: 'front-desk', contact: 'jane.smith@hotel.com', shift: 'Morning (7 AM - 3 PM)', status: 'active', salary: 3200, hireDate: '2021-03-10', image: IMAGE_URLS.staff[1], phone: '+1 (212) 555-0102' },
                { id: 'EMP-003', name: 'Robert Johnson', position: 'Head Chef', department: 'kitchen', contact: 'robert.j@hotel.com', shift: 'Evening (3 PM - 11 PM)', status: 'active', salary: 5000, hireDate: '2019-07-22', image: IMAGE_URLS.staff[2], phone: '+1 (212) 555-0103' },
                { id: 'EMP-004', name: 'Emily Williams', position: 'Housekeeping Supervisor', department: 'housekeeping', contact: 'emily.w@hotel.com', shift: 'Day (9 AM - 5 PM)', status: 'active', salary: 3500, hireDate: '2020-11-05', image: IMAGE_URLS.staff[3], phone: '+1 (212) 555-0104' },
                { id: 'EMP-005', name: 'Michael Brown', position: 'Maintenance Technician', department: 'maintenance', contact: 'michael.b@hotel.com', shift: 'Day (9 AM - 5 PM)', status: 'on-leave', salary: 3000, hireDate: '2021-08-14', image: IMAGE_URLS.staff[4], phone: '+1 (212) 555-0105' },
                { id: 'EMP-006', name: 'Sarah Davis', position: 'Concierge', department: 'front-desk', contact: 'sarah.d@hotel.com', shift: 'Evening (3 PM - 11 PM)', status: 'active', salary: 3400, hireDate: '2022-02-28', image: IMAGE_URLS.staff[5], phone: '+1 (212) 555-0106' },
                { id: 'EMP-007', name: 'David Wilson', position: 'Spa Manager', department: 'spa', contact: 'david.w@hotel.com', shift: 'Day (9 AM - 5 PM)', status: 'active', salary: 4200, hireDate: '2020-05-17', image: IMAGE_URLS.staff[6], phone: '+1 (212) 555-0107' },
                { id: 'EMP-008', name: 'Lisa Taylor', position: 'Housekeeper', department: 'housekeeping', contact: 'lisa.t@hotel.com', shift: 'Morning (7 AM - 3 PM)', status: 'active', salary: 2800, hireDate: '2022-09-12', image: IMAGE_URLS.staff[7], phone: '+1 (212) 555-0108' }
            ],
            services: [
                { id: 'SVC-001', name: 'Breakfast Buffet', department: 'restaurant', availability: '6 AM - 11 AM', price: '$25/person', status: 'active', image: IMAGE_URLS.services[0], description: 'International breakfast buffet with live cooking stations' },
                { id: 'SVC-002', name: 'Airport Transfer', department: 'transportation', availability: '24/7', price: '$50/one-way', status: 'active', image: IMAGE_URLS.services[1], description: 'Luxury car service to and from all major NYC airports' },
                { id: 'SVC-003', name: 'Spa Massage', department: 'spa', availability: '9 AM - 9 PM', price: '$80/hour', status: 'active', image: IMAGE_URLS.services[2], description: 'Professional massage therapy and wellness treatments' },
                { id: 'SVC-004', name: 'Room Service', department: 'restaurant', availability: '24/7', price: 'Menu-based', status: 'active', image: IMAGE_URLS.services[3], description: '24-hour in-room dining with chef-curated menu' },
                { id: 'SVC-005', name: 'Laundry Service', department: 'housekeeping', availability: '8 AM - 8 PM', price: 'Per item', status: 'active', image: IMAGE_URLS.services[4], description: 'Express laundry and dry cleaning service' },
                { id: 'SVC-006', name: 'Meeting Room', department: 'business', availability: '7 AM - 10 PM', price: '$100/hour', status: 'active', image: IMAGE_URLS.services[5], description: 'Fully equipped boardrooms with AV facilities' }
            ],
            reports: [
                { date: offsetIsoDate(0), occupancyRate: 85, revenue: 12540, newGuests: 24, rating: 4.8, bookings: 18 },
                { date: offsetIsoDate(-1), occupancyRate: 82, revenue: 11300, newGuests: 21, rating: 4.7, bookings: 15 },
                { date: offsetIsoDate(-2), occupancyRate: 88, revenue: 13200, newGuests: 28, rating: 4.9, bookings: 22 },
                { date: offsetIsoDate(-3), occupancyRate: 79, revenue: 10850, newGuests: 19, rating: 4.6, bookings: 14 },
                { date: offsetIsoDate(-4), occupancyRate: 91, revenue: 14300, newGuests: 32, rating: 4.9, bookings: 26 },
                { date: offsetIsoDate(-5), occupancyRate: 86, revenue: 12100, newGuests: 25, rating: 4.7, bookings: 19 },
                { date: offsetIsoDate(-6), occupancyRate: 84, revenue: 11800, newGuests: 22, rating: 4.6, bookings: 17 },
                { date: offsetIsoDate(-10), occupancyRate: 76, revenue: 9800, newGuests: 17, rating: 4.5, bookings: 13 },
                { date: offsetIsoDate(-14), occupancyRate: 89, revenue: 13650, newGuests: 29, rating: 4.8, bookings: 23 },
                { date: offsetIsoDate(-21), occupancyRate: 81, revenue: 11450, newGuests: 20, rating: 4.7, bookings: 16 }
            ]
        };
    }

    global.HotelDataConfig = {
        IMAGE_URLS,
        ROOM_RATES,
        ROOM_LABELS,
        createSeedData
    };
})(window);
