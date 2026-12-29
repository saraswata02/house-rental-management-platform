const User = require('../models/User');

// @desc    Get current user's profile
// @route   GET /api/users/profile
// @access  Private
const getProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user._id).populate({
            path: 'wishlist',
            match: { hiddenFromOwner: { $ne: true } },
        });
        await user.save();
        user.password = undefined;
        res.json(user);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Update current user's profile
// @route   PUT /api/users/profile
// @access  Private
const updateProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user._id);
        if (!user) return res.status(404).json({ message: 'User not found' });

        const { firstName, lastName, phone, dob, gender, role, address, password, confirmPassword } = req.body;

        if (firstName) user.firstName = firstName;
        if (lastName) user.lastName = lastName;
        if (phone) user.phone = phone;
        if (dob) user.dob = dob;
        if (gender) user.gender = gender;
        if (role && ['tenant', 'landlord'].includes(role)) {
            const currentIdField = user.role === 'landlord' ? 'ownerUserId' : 'tenantUserId';
            if (user.userId && !user[currentIdField]) {
                user[currentIdField] = user.userId;
            }
            user.role = role;
            if (!user.roles.includes(role)) user.roles.push(role);
            user.roleSelected = true;
        }
        if (address) user.address = { ...user.address, ...address };

        if (password || confirmPassword) {
            if (!password || !confirmPassword) {
                return res.status(400).json({ message: 'Please enter both password fields.' });
            }
            if (password !== confirmPassword) {
                return res.status(400).json({ message: 'Passwords do not match.' });
            }
            if (password.length < 6) {
                return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
            }
            user.password = password;
            user.passwordSet = true;
        }

        const updated = await user.save();
        res.json({
            _id: updated._id,
            userId: updated.userId,
            firstName: updated.firstName,
            lastName: updated.lastName,
            email: updated.email,
            phone: updated.phone,
            dob: updated.dob,
            gender: updated.gender,
            passwordSet: updated.passwordSet,
            role: updated.role,
            roles: updated.roles,
            profileCompleted: updated.profileCompleted,
            address: updated.address,
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const completeProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user._id);
        if (!user) return res.status(404).json({ message: 'User not found' });

        const missingFields = [];
        if (!String(user.firstName || '').trim()) missingFields.push('first name');
        if (!String(user.lastName || '').trim()) missingFields.push('last name');
        if (!String(user.email || '').trim()) missingFields.push('email');
        if (!String(user.phone || '').trim()) missingFields.push('phone');
        if (!String(user.dob || '').trim()) missingFields.push('date of birth');
        if (!String(user.gender || '').trim()) missingFields.push('gender');
        if (user.role === 'landlord') {
            if (!String(user.address?.street || '').trim()) missingFields.push('street');
            if (!String(user.address?.area || '').trim()) missingFields.push('area');
            if (!String(user.address?.district || '').trim()) missingFields.push('district');
            if (!String(user.address?.city || '').trim()) missingFields.push('city');
            if (!String(user.address?.state || '').trim()) missingFields.push('state');
            if (!String(user.address?.pincode || '').trim()) missingFields.push('pincode');
        }
        if (!user.passwordSet) missingFields.push('password');
        if (missingFields.length) {
            return res.status(400).json({
                message: `Please complete and save these profile fields before continuing: ${missingFields.join(', ')}. Profile photo is optional.`,
            });
        }

        user.profileCompleted = true;
        await user.save();
        res.json({ profileCompleted: user.profileCompleted });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Add property to wishlist
// @route   POST /api/users/wishlist/:propertyId
// @access  Private (Tenant)
const addToWishlist = async (req, res) => {
    try {
        const user = await User.findById(req.user._id);
        const propertyId = req.params.propertyId;

        // Validate the property actually exists
        const Property = require('../models/Property');
        const propertyExists = await Property.exists({
            _id: propertyId,
            hiddenFromOwner: { $ne: true },
        });
        if (!propertyExists) {
            return res.status(404).json({ message: 'Property not found' });
        }

        if (!user.wishlist.includes(propertyId)) {
            user.wishlist.push(propertyId);
            await user.save();
        }
        res.json({ message: 'Added to wishlist' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Remove property from wishlist
// @route   DELETE /api/users/wishlist/:propertyId
// @access  Private (Tenant)
const removeFromWishlist = async (req, res) => {
    try {
        const user = await User.findById(req.user._id);
        user.wishlist = user.wishlist.filter(id => id.toString() !== req.params.propertyId);
        await user.save();
        res.json({ message: 'Removed from wishlist' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get a specific user's public profile (name, avatar, role only)
// @route   GET /api/users/:userId
// @access  Public
const getPublicProfile = async (req, res) => {
    try {
        const user = await User.findById(req.params.userId).select('firstName lastName profilePicture role');
        if (!user) return res.status(404).json({ message: 'User not found' });
        res.json(user);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Upload / update profile picture
// @route   POST /api/users/profile/picture
// @access  Private
const uploadProfilePicture = async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
        const user = await User.findById(req.user._id);
        if (!user) return res.status(404).json({ message: 'User not found' });
        user.profilePicture = `/uploads/${req.file.filename}`;
        await user.save();
        res.json({ profilePicture: user.profilePicture });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Upgrade subscription plan (e.g. Free to Pro)
// @route   POST /api/users/upgrade-subscription
// @access  Private (Landlord)
const upgradeSubscription = async (req, res) => {
    try {
        const user = await User.findById(req.user._id);
        if (!user) return res.status(404).json({ message: 'User not found' });

        user.subscriptionPlan = 'pro';
        await user.save();

        res.json({
            message: 'Successfully upgraded to Pro! You now have unlimited visit dates.',
            subscriptionPlan: user.subscriptionPlan
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { getProfile, updateProfile, completeProfile, addToWishlist, removeFromWishlist, getPublicProfile, uploadProfilePicture, upgradeSubscription };
