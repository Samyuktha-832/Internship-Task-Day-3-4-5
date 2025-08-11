// ===== GLOBAL VARIABLES =====
let customers = [];
let isEditing = false;
let editingCustomerId = null;

// ===== DOM ELEMENTS =====
const customerForm = document.getElementById('customerForm');
const customerList = document.getElementById('customerList');
const emptyState = document.getElementById('emptyState');
const loadingSpinner = document.getElementById('loadingSpinner');
const customerCount = document.getElementById('customerCount');
const toastContainer = document.getElementById('toastContainer');

// Form inputs
const customerName = document.getElementById('customerName');
const customerEmail = document.getElementById('customerEmail');
const customerPhone = document.getElementById('customerPhone');
const submitBtn = document.getElementById('submitBtn');
const resetBtn = document.getElementById('resetBtn');

// Modal elements
const editModal = new bootstrap.Modal(document.getElementById('editModal'));
const deleteModal = new bootstrap.Modal(document.getElementById('deleteModal'));
const editForm = document.getElementById('editForm');
const saveChangesBtn = document.getElementById('saveChangesBtn');
const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');

// Edit form inputs
const editCustomerId = document.getElementById('editCustomerId');
const editName = document.getElementById('editName');
const editEmail = document.getElementById('editEmail');
const editPhone = document.getElementById('editPhone');
const deleteCustomerId = document.getElementById('deleteCustomerId');
const deleteCustomerName = document.getElementById('deleteCustomerName');

// ===== API SERVICE FUNCTIONS =====
const API = {
    baseURL: '/api',
    
    // GET all customers
    async getCustomers() {
        try {
            const response = await fetch(`${this.baseURL}/customers`);
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.message || 'Failed to fetch customers');
            }
            
            return data;
        } catch (error) {
            console.error('API Error - Get Customers:', error);
            throw error;
        }
    },
    
    // POST new customer
    async addCustomer(customerData) {
        try {
            const response = await fetch(`${this.baseURL}/customers`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(customerData)
            });
            
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.message || 'Failed to add customer');
            }
            
            return data;
        } catch (error) {
            console.error('API Error - Add Customer:', error);
            throw error;
        }
    },
    
    // PUT update customer
    async updateCustomer(customerId, customerData) {
        try {
            const response = await fetch(`${this.baseURL}/customers/${customerId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(customerData)
            });
            
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.message || 'Failed to update customer');
            }
            
            return data;
        } catch (error) {
            console.error('API Error - Update Customer:', error);
            throw error;
        }
    },
    
    // DELETE customer
    async deleteCustomer(customerId) {
        try {
            const response = await fetch(`${this.baseURL}/customers/${customerId}`, {
                method: 'DELETE'
            });
            
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.message || 'Failed to delete customer');
            }
            
            return data;
        } catch (error) {
            console.error('API Error - Delete Customer:', error);
            throw error;
        }
    }
};

// ===== TOAST NOTIFICATION SYSTEM =====
function showToast(message, type = 'info', duration = 4000) {
    const toastId = 'toast_' + Date.now();
    const iconMap = {
        success: 'bi-check-circle-fill',
        error: 'bi-x-circle-fill',
        info: 'bi-info-circle-fill',
        warning: 'bi-exclamation-triangle-fill'
    };
    
    const toastHTML = `
        <div id="${toastId}" class="toast toast-premium toast-${type}" role="alert" aria-live="assertive" aria-atomic="true">
            <div class="toast-header">
                <i class="bi ${iconMap[type]} me-2"></i>
                <strong class="me-auto">${type.charAt(0).toUpperCase() + type.slice(1)}</strong>
                <button type="button" class="btn-close btn-close-white" data-bs-dismiss="toast" aria-label="Close"></button>
            </div>
            <div class="toast-body">
                ${message}
            </div>
        </div>
    `;
    
    toastContainer.insertAdjacentHTML('beforeend', toastHTML);
    const toastElement = document.getElementById(toastId);
    const toast = new bootstrap.Toast(toastElement, { delay: duration });
    
    toast.show();
    
    // Remove toast element after it's hidden
    toastElement.addEventListener('hidden.bs.toast', () => {
        toastElement.remove();
    });
}

// ===== FORM VALIDATION =====
function validateForm(name, email, phone) {
    const errors = [];
    
    // Name validation
    if (!name || name.trim().length < 2) {
        errors.push('Name must be at least 2 characters long');
    }
    
    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
        errors.push('Please provide a valid email address');
    }
    
    // Phone validation
    const phoneRegex = /^[\d\s\-\+\(\)]+$/;
    if (!phone || !phoneRegex.test(phone) || phone.trim().length < 8) {
        errors.push('Please provide a valid phone number (minimum 8 digits)');
    }
    
    return errors;
}

function showFormValidation(input, isValid, message = '') {
    if (isValid) {
        input.classList.remove('is-invalid');
        input.classList.add('is-valid');
    } else {
        input.classList.remove('is-valid');
        input.classList.add('is-invalid');
        const feedback = input.nextElementSibling;
        if (feedback && feedback.classList.contains('invalid-feedback')) {
            feedback.textContent = message;
        }
    }
}

function clearFormValidation() {
    const inputs = [customerName, customerEmail, customerPhone];
    inputs.forEach(input => {
        input.classList.remove('is-valid', 'is-invalid');
    });
}

// ===== LOADING STATES =====
function setButtonLoading(button, isLoading) {
    if (isLoading) {
        button.classList.add('btn-loading');
        button.disabled = true;
    } else {
        button.classList.remove('btn-loading');
        button.disabled = false;
    }
}

function showLoadingSpinner(show = true) {
    if (show) {
        loadingSpinner.classList.remove('d-none');
        customerList.style.display = 'none';
        emptyState.style.display = 'none';
    } else {
        loadingSpinner.classList.add('d-none');
    }
}

// ===== CUSTOMER LIST MANAGEMENT =====
function updateCustomerCount() {
    const count = customers.length;
    customerCount.textContent = count === 0 ? 'No customers' : 
                               count === 1 ? '1 customer' : `${count} customers`;
}

function showEmptyState(show = true) {
    if (show && customers.length === 0) {
        emptyState.style.display = 'block';
        customerList.style.display = 'none';
    } else {
        emptyState.style.display = 'none';
        customerList.style.display = 'block';
    }
}

function renderCustomerList() {
    customerList.innerHTML = '';
    
    if (customers.length === 0) {
        showEmptyState(true);
        updateCustomerCount();
        return;
    }
    
    showEmptyState(false);
    
    customers.forEach(customer => {
        const customerItem = document.createElement('div');
        customerItem.className = 'customer-item';
        customerItem.innerHTML = `
            <div class="row align-items-center">
                <div class="col-md-8">
                    <div class="customer-info">
                        <h5>${escapeHtml(customer.name)}</h5>
                        <div class="customer-detail">
                            <i class="bi bi-envelope"></i>
                            <span>${escapeHtml(customer.email)}</span>
                        </div>
                        <div class="customer-detail">
                            <i class="bi bi-telephone"></i>
                            <span>${escapeHtml(customer.phone)}</span>
                        </div>
                        ${customer.createdAt ? `
                            <div class="customer-detail">
                                <i class="bi bi-calendar"></i>
                                <span>Added ${new Date(customer.createdAt).toLocaleDateString()}</span>
                            </div>
                        ` : ''}
                    </div>
                </div>
                <div class="col-md-4 text-end">
                    <div class="customer-actions">
                        <button class="action-btn btn-edit" onclick="openEditModal('${customer.id}')" 
                                title="Edit customer">
                            <i class="bi bi-pencil"></i>
                        </button>
                        <button class="action-btn btn-delete" onclick="openDeleteModal('${customer.id}', '${escapeHtml(customer.name)}')" 
                                title="Delete customer">
                            <i class="bi bi-trash"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        customerList.appendChild(customerItem);
    });
    
    updateCustomerCount();
}

// ===== UTILITY FUNCTIONS =====
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function resetForm() {
    customerForm.reset();
    clearFormValidation();
    isEditing = false;
    editingCustomerId = null;
    submitBtn.innerHTML = '<i class="bi bi-plus-circle me-2"></i><span class="btn-text">Add Customer</span>';
}

// ===== MAIN FUNCTIONS =====
async function loadCustomers() {
    try {
        showLoadingSpinner(true);
        const response = await API.getCustomers();
        customers = response.data || [];
        renderCustomerList();
    } catch (error) {
        showToast('Failed to load customers. Please refresh the page.', 'error');
        console.error('Load customers error:', error);
    } finally {
        showLoadingSpinner(false);
    }
}

async function addCustomer(customerData) {
    try {
        setButtonLoading(submitBtn, true);
        const response = await API.addCustomer(customerData);
        
        // Add the new customer to the local array
        customers.push(response.data);
        renderCustomerList();
        
        showToast('Customer added successfully! 🎉', 'success');
        resetForm();
    } catch (error) {
        showToast(error.message || 'Failed to add customer', 'error');
    } finally {
        setButtonLoading(submitBtn, false);
    }
}

async function updateCustomer(customerId, customerData) {
    try {
        setButtonLoading(saveChangesBtn, true);
        const response = await API.updateCustomer(customerId, customerData);
        
        // Update the customer in the local array
        const customerIndex = customers.findIndex(c => c.id === customerId);
        if (customerIndex !== -1) {
            customers[customerIndex] = response.data;
            renderCustomerList();
        }
        
        showToast('Customer updated successfully! ✨', 'success');
        editModal.hide();
    } catch (error) {
        showToast(error.message || 'Failed to update customer', 'error');
    } finally {
        setButtonLoading(saveChangesBtn, false);
    }
}

async function deleteCustomer(customerId) {
    try {
        setButtonLoading(confirmDeleteBtn, true);
        await API.deleteCustomer(customerId);
        
        // Remove the customer from the local array
        customers = customers.filter(c => c.id !== customerId);
        renderCustomerList();
        
        showToast('Customer deleted successfully! 🗑️', 'success');
        deleteModal.hide();
    } catch (error) {
        showToast(error.message || 'Failed to delete customer', 'error');
    } finally {
        setButtonLoading(confirmDeleteBtn, false);
    }
}

// ===== MODAL FUNCTIONS =====
function openEditModal(customerId) {
    const customer = customers.find(c => c.id === customerId);
    if (!customer) {
        showToast('Customer not found', 'error');
        return;
    }
    
    editCustomerId.value = customer.id;
    editName.value = customer.name;
    editEmail.value = customer.email;
    editPhone.value = customer.phone;
    
    editModal.show();
}

function openDeleteModal(customerId, customerName) {
    deleteCustomerId.value = customerId;
    deleteCustomerName.textContent = customerName;
    deleteModal.show();
}

// ===== EVENT LISTENERS =====

// Customer form submission
customerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const name = customerName.value.trim();
    const email = customerEmail.value.trim();
    const phone = customerPhone.value.trim();
    
    // Validate form
    const errors = validateForm(name, email, phone);
    
    // Show individual field validation
    showFormValidation(customerName, name.length >= 2, 'Name must be at least 2 characters long');
    showFormValidation(customerEmail, /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 'Please provide a valid email address');
    showFormValidation(customerPhone, /^[\d\s\-\+\(\)]+$/.test(phone) && phone.length >= 8, 'Please provide a valid phone number');
    
    if (errors.length > 0) {
        showToast(errors[0], 'error');
        return;
    }
    
    const customerData = { name, email, phone };
    await addCustomer(customerData);
});

// Reset form
resetBtn.addEventListener('click', () => {
    resetForm();
});

// Edit form submission
editForm.addEventListener('submit', (e) => {
    e.preventDefault();
});

// Save changes button
saveChangesBtn.addEventListener('click', async () => {
    const customerId = editCustomerId.value;
    const name = editName.value.trim();
    const email = editEmail.value.trim();
    const phone = editPhone.value.trim();
    
    // Validate form
    const errors = validateForm(name, email, phone);
    if (errors.length > 0) {
        showToast(errors[0], 'error');
        return;
    }
    
    const customerData = { name, email, phone };
    await updateCustomer(customerId, customerData);
});

// Confirm delete button
confirmDeleteBtn.addEventListener('click', async () => {
    const customerId = deleteCustomerId.value;
    await deleteCustomer(customerId);
});

// Real-time form validation
customerName.addEventListener('input', () => {
    const isValid = customerName.value.trim().length >= 2;
    showFormValidation(customerName, isValid, 'Name must be at least 2 characters long');
});

customerEmail.addEventListener('input', () => {
    const isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.value);
    showFormValidation(customerEmail, isValid, 'Please provide a valid email address');
});

customerPhone.addEventListener('input', () => {
    const phone = customerPhone.value.trim();
    const isValid = /^[\d\s\-\+\(\)]+$/.test(phone) && phone.length >= 8;
    showFormValidation(customerPhone, isValid, 'Please provide a valid phone number');
});

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 Customer Management App Initialized on Port 5500');
    loadCustomers();
    
    // Show welcome message
    setTimeout(() => {
        showToast('Welcome to Customer Management! 👋', 'info', 3000);
    }, 500);
});

// ===== GLOBAL ERROR HANDLER =====
window.addEventListener('error', (e) => {
    console.error('Global error:', e.error);
    showToast('Something went wrong. Please try again.', 'error');
});

// ===== EXPORT FOR GLOBAL ACCESS =====
window.openEditModal = openEditModal;
window.openDeleteModal = openDeleteModal;