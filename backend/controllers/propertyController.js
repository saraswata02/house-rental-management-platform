const Property = require('../models/Property');
const Notification = require('../models/Notification');
const Visit = require('../models/Visit');
const path = require('path');
const { isGoogleMapsUrl, extractGoogleMapsCoordinates } = require('../utils/googleMapsLocation');

// @desc    Get all properties (with optional filters)
// @route   GET /api/properties
// @access  Public
const getAllProperties = async (req, res) => {
    try {
        const { location, bhk, minRent, maxRent, sort, availabilityStatus, amenity, petFriendly } = req.query;
        const filter = { hiddenFromOwner: { $ne: true } };
        // If a specific availability filter is sent, use it; otherwise default to 'available'
        if (availabilityStatus) {
            filter.availabilityStatus = availabilityStatus;
        } else {
            filter.availabilityStatus = 'available';
        }

        if (location) filter.location = { $regex: location, $options: 'i' };
        if (bhk) filter.bhk = bhk;
        if (amenity && petFriendly === 'true') {
            filter.amenities = { $all: [
                { $elemMatch: { $regex: amenity, $options: 'i' } },
                { $elemMatch: { $regex: 'pet', $options: 'i' } },
            ] };
        } else if (amenity) {
            filter.amenities = { $regex: amenity, $options: 'i' };
        } else if (petFriendly === 'true') {
            filter.amenities = { $regex: 'pet', $options: 'i' };
        }
        if (minRent || maxRent) {
            filter.rent = {};
            if (minRent) filter.rent.$gte = Number(minRent);
            if (maxRent) filter.rent.$lte = Number(maxRent);
        }

        let query = Property.find(filter).populate('landlord', 'firstName lastName email phone');

        if (sort === 'newest') query = query.sort({ createdAt: -1 });
        else if (sort === 'price_asc') query = query.sort({ rent: 1 });
        else if (sort === 'price_desc') query = query.sort({ rent: -1 });
        else if (sort === 'rating') query = query.sort({ rating: -1 });
        else query = query.sort({ createdAt: -1 });

        const properties = await query;
        res.json(properties);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get single property by ID (increments views)
// @route   GET /api/properties/:id
// @access  Public
const getPropertyById = async (req, res) => {
    try {
        const property = await Property.findById(req.params.id)
            .populate('landlord', 'firstName lastName email phone profilePicture');

        if (!property || property.hiddenFromOwner) {
            return res.status(404).json({ message: 'Property not found' });
        }

        // Increment view count
        property.views += 1;
        await property.save();

        res.json(property);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get properties owned by the logged-in landlord
// @route   GET /api/properties/owner/mine
// @access  Private (Landlord)
const getMyProperties = async (req, res) => {
    try {
        const properties = await Property.find({
            landlord: req.user._id,
            hiddenFromOwner: { $ne: true },
        }).sort({ createdAt: -1 });
        res.json(properties);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Create a new property
// @route   POST /api/properties
// @access  Private (Landlord)
const createProperty = async (req, res) => {
    try {
        const {
            title,
            description,
            state,
            district,
            city,
            location,
            googleMapsUrl,
            preferredLifestyle,
            rent,
            bhk,
            propertyType,
            amenities,
            lat,
            lng,
            bathrooms,
            availableDates,
        } = req.body;

        if (!title || !description || !state || !district || !city || !location || !preferredLifestyle || !rent) {
            return res.status(400).json({ message: 'Please fill all required property details.' });
        }
        if (googleMapsUrl && !isGoogleMapsUrl(googleMapsUrl)) {
            return res.status(400).json({ message: 'Please provide a valid Google Maps location link.' });
        }
        const hasLatitude = lat !== undefined && String(lat).trim() !== '';
        const hasLongitude = lng !== undefined && String(lng).trim() !== '';
        if (hasLatitude !== hasLongitude) {
            return res.status(400).json({ message: 'Please provide both latitude and longitude.' });
        }
        const submittedCoordinates = hasLatitude
            ? { lat: Number(lat), lng: Number(lng) }
            : null;
        if (submittedCoordinates && (
            !Number.isFinite(submittedCoordinates.lat) ||
            !Number.isFinite(submittedCoordinates.lng) ||
            submittedCoordinates.lat < -90 ||
            submittedCoordinates.lat > 90 ||
            submittedCoordinates.lng < -180 ||
            submittedCoordinates.lng > 180
        )) {
            return res.status(400).json({ message: 'Please provide valid map coordinates.' });
        }
        if (!submittedCoordinates && !googleMapsUrl) {
            return res.status(400).json({ message: 'Please select the property location on the map.' });
        }

        let dates = [];
        if (availableDates) {
            if (Array.isArray(availableDates)) {
                dates = availableDates;
            } else if (typeof availableDates === 'string') {
                try {
                    const parsed = JSON.parse(availableDates);
                    dates = Array.isArray(parsed) ? parsed : [availableDates];
                } catch {
                    dates = availableDates.split(',').map(d => d.trim()).filter(Boolean);
                }
            }
        }

        // Subscription check: Free tier max 3 dates
        const userPlan = req.user.subscriptionPlan || 'free';
        if (userPlan === 'free' && dates.length > 3) {
            return res.status(403).json({
                message: 'Free tier allows up to 3 available visit dates. Please upgrade to Pro for unlimited dates.',
                requiresSubscription: true
            });
        }

        const images = req.files ? req.files.map(f => `/uploads/${f.filename}`) : [];

        const property = await Property.create({
            title,
            description,
            state,
            district,
            city,
            location,
            googleMapsUrl: googleMapsUrl?.trim() || '',
            googleMapsCoordinates: submittedCoordinates || extractGoogleMapsCoordinates(googleMapsUrl),
            preferredLifestyle,
            rent: Number(rent),
            bhk,
            propertyType: propertyType || 'Apartment',
            images,
            amenities: amenities ? (Array.isArray(amenities) ? amenities : amenities.split(',')) : [],
            lat: submittedCoordinates?.lat ?? 20.2961,
            lng: submittedCoordinates?.lng ?? 85.8245,
            bathrooms: bathrooms ? Number(bathrooms) : 1,
            availableDates: dates,
            landlord: req.user._id,
        });

        // Create notification for landlord
        await Notification.create({
            user: req.user._id,
            icon: '🏠',
            title: 'Property Listed',
            message: `${title} has been published successfully with ${dates.length} available visit date(s).`,
        });

        res.status(201).json(property);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Update a property
// @route   PUT /api/properties/:id
// @access  Private (Landlord)
const updateProperty = async (req, res) => {
    try {
        const property = await Property.findById(req.params.id);
        if (!property) return res.status(404).json({ message: 'Property not found' });

        if (property.landlord.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Not authorized to update this property' });
        }

        const { title, description, state, district, city, location, googleMapsUrl, preferredLifestyle, rent, bhk, amenities, availabilityStatus, availableDates, lat, lng } = req.body;
        if (googleMapsUrl && !isGoogleMapsUrl(googleMapsUrl)) {
            return res.status(400).json({ message: 'Please provide a valid Google Maps location link.' });
        }
        if (title) property.title = title;
        if (description) property.description = description;
        if (state) property.state = state;
        if (district) property.district = district;
        if (city) property.city = city;
        if (location) property.location = location;
        if (googleMapsUrl !== undefined) {
            property.googleMapsUrl = googleMapsUrl.trim();
            property.googleMapsCoordinates = googleMapsUrl.trim()
                ? extractGoogleMapsCoordinates(googleMapsUrl)
                : undefined;
        }
        const hasLatitude = lat !== undefined && String(lat).trim() !== '';
        const hasLongitude = lng !== undefined && String(lng).trim() !== '';
        if (hasLatitude !== hasLongitude) {
            return res.status(400).json({ message: 'Please provide both latitude and longitude.' });
        }
        if (hasLatitude) {
            const submittedLat = Number(lat);
            const submittedLng = Number(lng);
            if (
                !Number.isFinite(submittedLat) ||
                !Number.isFinite(submittedLng) ||
                submittedLat < -90 ||
                submittedLat > 90 ||
                submittedLng < -180 ||
                submittedLng > 180
            ) {
                return res.status(400).json({ message: 'Please provide valid map coordinates.' });
            }
            property.lat = submittedLat;
            property.lng = submittedLng;
            property.googleMapsCoordinates = { lat: submittedLat, lng: submittedLng };
            property.googleMapsUrl = '';
        }
        if (preferredLifestyle) property.preferredLifestyle = preferredLifestyle;
        if (rent) property.rent = Number(rent);
        if (bhk) property.bhk = bhk;
        if (amenities) property.amenities = Array.isArray(amenities) ? amenities : amenities.split(',');
        if (availabilityStatus) property.availabilityStatus = availabilityStatus;
        if (availableDates !== undefined) {
            let dates = [];
            if (Array.isArray(availableDates)) {
                dates = availableDates;
            } else if (typeof availableDates === 'string') {
                try {
                    const parsed = JSON.parse(availableDates);
                    dates = Array.isArray(parsed) ? parsed : [availableDates];
                } catch {
                    dates = availableDates.split(',').map(d => d.trim()).filter(Boolean);
                }
            }
            const userPlan = req.user.subscriptionPlan || 'free';
            if (userPlan === 'free' && dates.length > 3) {
                return res.status(403).json({
                    message: 'Free tier allows up to 3 available visit dates. Please upgrade to Pro for unlimited dates.',
                    requiresSubscription: true
                });
            }
            property.availableDates = dates;
        }
        if (req.files && req.files.length > 0) {
            property.images = req.files.map(f => `/uploads/${f.filename}`);
        }

        const updated = await property.save();
        res.json(updated);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Delete a property
// @route   DELETE /api/properties/:id
// @access  Private (Landlord)
const deleteProperty = async (req, res) => {
    try {
        const property = await Property.findById(req.params.id);
        if (!property) return res.status(404).json({ message: 'Property not found' });

        if (property.landlord.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Not authorized to delete this property' });
        }

        const visits = await Visit.find({ property: property._id }).select('tenant');
        property.hiddenFromOwner = true;
        await property.save();

        await Promise.all(visits.map((visit) => Notification.create({
            user: visit.tenant,
            icon: '⚠️',
            title: 'Property Removed by Owner',
            message: `Due to some problems, the owner has removed "${property.title}" from their property post. Please go for more properties.`,
        })));

        res.json({ message: 'You removed this property from your dashboard' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { getAllProperties, getPropertyById, getMyProperties, createProperty, updateProperty, deleteProperty };
