const { body, validationResult } = require('express-validator');

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ 
      error: 'Validation failed',
      details: errors.array() 
    });
  }
  next();
};

// User registration and update validation
const validateUserInput = [
  body('name')
    .isLength({ min: 20, max: 60 })
    .withMessage('Name must be between 20 and 60 characters')
    .trim()
    .escape(),
  
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Must be a valid email address'),
  
  body('address')
    .isLength({ max: 400 })
    .withMessage('Address must not exceed 400 characters')
    .trim()
    .escape(),
  
  body('password')
    .isLength({ min: 8, max: 16 })
    .withMessage('Password must be between 8 and 16 characters')
    .matches(/^(?=.*[A-Z])(?=.*[!@#$%^&*])/)
    .withMessage('Password must contain at least one uppercase letter and one special character'),
  
  handleValidationErrors
];

// Store validation
const validateStoreInput = [
  body('name')
    .isLength({ min: 1, max: 100 })
    .withMessage('Store name must not exceed 100 characters')
    .trim()
    .escape(),
  
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Must be a valid email address'),
  
  body('address')
    .isLength({ max: 400 })
    .withMessage('Address must not exceed 400 characters')
    .trim()
    .escape(),
  
  handleValidationErrors
];

// Rating validation
const validateRatingInput = [
  body('rating')
    .isInt({ min: 1, max: 5 })
    .withMessage('Rating must be between 1 and 5'),
  
  handleValidationErrors
];

// Password update validation
const validatePasswordUpdate = [
  body('currentPassword')
    .notEmpty()
    .withMessage('Current password is required'),
  
  body('newPassword')
    .isLength({ min: 8, max: 16 })
    .withMessage('New password must be between 8 and 16 characters')
    .matches(/^(?=.*[A-Z])(?=.*[!@#$%^&*])/)
    .withMessage('New password must contain at least one uppercase letter and one special character'),
  
  handleValidationErrors
];

// Search and filter validation
const validateSearchParams = [
  body('search')
    .optional()
    .isLength({ max: 100 })
    .withMessage('Search term must not exceed 100 characters')
    .trim()
    .escape(),
  
  body('role')
    .optional()
    .isIn(['system_admin', 'normal_user', 'store_owner'])
    .withMessage('Invalid role specified'),
  
  handleValidationErrors
];

module.exports = {
  validateUserInput,
  validateStoreInput,
  validateRatingInput,
  validatePasswordUpdate,
  validateSearchParams,
  handleValidationErrors
}; 