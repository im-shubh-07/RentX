const sampleAssets = [
    {
        title: "Sony FX3 Cinema Line 4K Camera Kit",
        category: "cameras",
        description: "Full-frame 4K 120fps cinema camera with 24-70mm GM lens kit, top handle XLR audio unit, and 3 high-capacity batteries.",
        pricePerDay: 1800,
        securityDeposit: 6000,
        specs: ["Full-Frame 10.2MP Sensor", "4K 120fps RAW", "Active Cooling Fan", "Dual CFexpress Slots"],
        location: {
            city: "Patna",
            state: "Bihar",
            address: "Boring Road, Patna",
            lat: 25.6127,
            lng: 85.1589,
        },
        images: [
            "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80",
        ],
        status: "published",
    },
    {
        title: "DJI Mavic 3 Pro Cine Drone (Tri-Camera)",
        category: "cameras",
        description: "Tri-camera flagship drone with 43-min flight time, omnidirectional obstacle avoidance, and 15km video transmission.",
        pricePerDay: 2500,
        securityDeposit: 8000,
        specs: ["Hasselblad 4/3 CMOS", "43 Min Flight Time", "15km HD Transmission", "Omnidirectional Radar"],
        location: {
            city: "Madhepura",
            state: "Bihar",
            address: "BPMCE Campus, Madhepura",
            lat: 25.9255,
            lng: 86.7915,
        },
        images: [
            "https://images.unsplash.com/photo-1508614589041-895b88991e3e?auto=format&fit=crop&w=800&q=80",
        ],
        status: "published",
    },
    {
        title: "Mahindra 575 DI High-Torque Tractor",
        category: "farming",
        description: "Heavy duty 45 HP agricultural tractor with rotavator attachment, perfect for field cultivation and farm haulage.",
        pricePerDay: 2200,
        securityDeposit: 5000,
        specs: ["45 HP Engine", "Dual Clutch", "Rotavator Included", "Fuel Efficient"],
        location: {
            city: "Muzaffarpur",
            state: "Bihar",
            address: "NH-28 Bypass, Muzaffarpur",
            lat: 26.1209,
            lng: 85.3647,
        },
        images: [
            "https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&w=800&q=80",
        ],
        status: "published",
    },
    {
        title: "Bosch Professional Cordless Power Tool Kit",
        category: "tools",
        description: "18V cordless rotary hammer drill, angle grinder, impact wrench, and 2x 5.0Ah Li-ion batteries with fast charger.",
        pricePerDay: 500,
        securityDeposit: 1500,
        specs: ["18V Brushless Motor", "2x 5.0Ah Batteries", "Impact Wrench Included", "Heavy Duty Case"],
        location: {
            city: "Patna",
            state: "Bihar",
            address: "Kankarbagh, Patna",
            lat: 25.5941,
            lng: 85.1376,
        },
        images: [
            "https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=800&q=80",
        ],
        status: "published",
    },
    {
        title: "Yamaha 5.5 kVA Silent Portable Generator",
        category: "construction",
        description: "Heavy duty silent portable petrol generator with inverter technology, ideal for outdoor events and film shoots.",
        pricePerDay: 1500,
        securityDeposit: 4000,
        specs: ["5.5 kVA Output", "Silent Canopy", "Key Start & Recoil", "Low Fuel Consumption"],
        location: {
            city: "Gaya",
            state: "Bihar",
            address: "Civil Lines, Gaya",
            lat: 24.7955,
            lng: 85.0002,
        },
        images: [
            "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80",
        ],
        status: "published",
    },
];

module.exports = { data: sampleAssets };