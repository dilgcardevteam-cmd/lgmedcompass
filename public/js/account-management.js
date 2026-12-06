// account-management.js

// ================================
// FILTER FUNCTIONS
// ================================
window.clearSearch = function () {
    const input = document.querySelector('input[name="name"]');
    if (input) {
        input.value = "";
        input.form.submit();
    }
};

window.toggleDropdown = function (dropdownId) {
    const target = document.getElementById(dropdownId);
    document.querySelectorAll('.dropdown-menu').forEach(menu => {
        if (menu.id !== dropdownId) menu.classList.remove('show');
    });
    if (target) target.classList.toggle('show');
};

document.addEventListener('click', function (event) {
    document.querySelectorAll('[data-dropdown]').forEach(dropdown => {
        if (!dropdown.contains(event.target)) {
            const menu = dropdown.querySelector('.dropdown-menu');
            if (menu) menu.classList.remove('show');
        }
    });
});

// ================================
// COLOR PICKER SYNC
// ================================
document.addEventListener('DOMContentLoaded', function () {
    const colorInput = document.getElementById('sectionColor');
    const hexInput = document.getElementById('sectionColorHex');
    if (colorInput && hexInput) {
        colorInput.addEventListener('input', function () {
            hexInput.value = this.value.toUpperCase();
        });
        hexInput.addEventListener('input', function () {
            let value = this.value.trim();
            if (value && !value.startsWith('#')) value = '#' + value;
            value = value.toUpperCase();
            if (/^#([0-9A-F]{3}){1,2}$/.test(value)) colorInput.value = value;
            this.value = value;
        });
    }
});

// ================================
// SECTION MODAL
// ================================
function getSectionModalElements() {
    return {
        modal: document.getElementById('sectionModal'),
        title: document.getElementById('sectionModalTitle'),
        idInput: document.getElementById('sectionId'),
        nameInput: document.getElementById('sectionName'),
        colorInput: document.getElementById('sectionColor'),
    };
}

window.openSectionModal = function () {
    const { modal, title, idInput, nameInput, colorInput } = getSectionModalElements();
    const hexInput = document.getElementById('sectionColorHex');
    title.innerText = "Add Section";
    idInput.value = "";
    nameInput.value = "";
    colorInput.value = "#000000";
    if (hexInput) hexInput.value = "#000000";
    modal.classList.remove('hidden');
};

window.editSection = function (id, name, color) {
    const { modal, title, idInput, nameInput, colorInput } = getSectionModalElements();
    const hexInput = document.getElementById('sectionColorHex');
    title.innerText = "Edit Section";
    idInput.value = id;
    nameInput.value = name;
    colorInput.value = color;
    if (hexInput) hexInput.value = color.toUpperCase();
    modal.classList.remove('hidden');
};

window.closeSectionModal = function () {
    const { modal } = getSectionModalElements();
    modal.classList.add('hidden');
};

window.saveSection = function () {
    const { idInput, nameInput, colorInput } = getSectionModalElements();
    const sectionId = idInput.value;
    const sectionName = nameInput.value.trim();
    const sectionColor = colorInput.value;
    if (!sectionName) {
        showDynamicToast('Section name is required.', 'error');
        return;
    }

    const url = sectionId ? `/sections/${sectionId}` : `/sections`;
    const method = sectionId ? 'PUT' : 'POST';

    fetch(url, {
        method: method,
        headers: {
            'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        },
        body: JSON.stringify({ name: sectionName, color: sectionColor })
    })
    .then(async response => {
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Failed to save section');
        }
        return response.json();
    })
    .then(data => {
        closeSectionModal();
        showDynamicToast(data.message || 'Section saved successfully', 'success');
        setTimeout(() => location.reload(), 500);
    })
    .catch(error => {
        showDynamicToast(error.message || 'Error saving section', 'error');
    });
};

window.deleteSection = async function (sectionId, sectionName = 'this section') {
    const confirmed = await showConfirmModal({
        title: 'Delete Section',
        message: `Are you sure you want to delete "${sectionName}"?`,
        confirmText: 'Delete',
        warning: 'This action cannot be undone.'
    });
    if (!confirmed) return;

    try {
        const response = await fetch(`/sections/${sectionId}`, {
            method: 'DELETE',
            headers: {
                'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
                'Accept': 'application/json'
            }
        });
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Failed to delete section');
        }
        const data = await response.json();
        showDynamicToast(data.message || 'Section deleted successfully', 'success');
        setTimeout(() => location.reload(), 500);
    } catch (error) {
        showDynamicToast(error.message, 'error');
    }
};

// ================================
// UTILITY FUNCTIONS
// ================================
function escapeHtml(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function showDynamicToast(message, type = 'success') {
    const existing = document.getElementById('dynamicToast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.id = 'dynamicToast';
    toast.className = `fixed top-6 right-6 z-[9999] w-96 max-w-full p-4 rounded-lg border-l-4 ${
        type === 'success' ? 'border-green-600' : 'border-red-600'
    } bg-white shadow-xl flex items-center gap-3`;

    toast.innerHTML = `
        <svg class="w-6 h-6 ${type === 'success' ? 'text-green-600' : 'text-red-600'} flex-shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            ${type === 'success' 
                ? '<path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/>'
                : '<path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01M5.07 19h13.86c1.54 0 2.5-1.67 1.73-3L13.73 4c-.77-1.33-2.69-1.33-3.46 0L3.34 16c-.77 1.33.19 3 1.73 3z"/>'
            }
        </svg>
        <span class="${type === 'success' ? 'text-green-800' : 'text-red-800'} text-sm font-medium">${message}</span>
        <button onclick="this.parentElement.remove()" class="ml-auto ${type === 'success' ? 'text-green-600' : 'text-red-600'} font-bold">×</button>
    `;

    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 4000);
}

// ================================
// CONFIRMATION MODAL (Promise-based)
// ================================
window.showConfirmModal = function(options) {
    return new Promise((resolve) => {
        const modal = document.getElementById('confirmModal');
        if (!modal) return resolve(false);

        document.getElementById('confirmModalTitle').innerText = options.title || 'Confirm Delete';
        document.getElementById('confirmModalMessage').innerText = options.message || 'Are you sure you want to delete this item?';
        const warningEl = document.getElementById('confirmModalWarning');
        if (options.warning === false) {
            warningEl.style.display = 'none';
        } else {
            warningEl.style.display = 'block';
            warningEl.innerText = options.warning || 'This action cannot be undone.';
        }
        document.getElementById('confirmModalBtn').innerText = options.confirmText || 'Delete';

        const onConfirm = () => {
            closeConfirmModal();
            resolve(true);
        };
        const onCancel = () => {
            closeConfirmModal();
            resolve(false);
        };

        // Store handlers on the modal element
        modal._confirmHandler = onConfirm;
        modal._cancelHandler = onCancel;

        modal.classList.add('show');
    });
};

window.closeConfirmModal = function() {
    const modal = document.getElementById('confirmModal');
    if (!modal) return;
    modal.classList.remove('show');
    delete modal._confirmHandler;
    delete modal._cancelHandler;
};

// ================================
// INLINE EDIT FOR SECTION & ROLE
// ================================
document.addEventListener('DOMContentLoaded', function () {
    // --- Modal event listeners (once) ---
    const modal = document.getElementById('confirmModal');
    const confirmBtn = document.getElementById('confirmModalBtn');
    if (confirmBtn) {
        confirmBtn.addEventListener('click', function() {
            if (modal._confirmHandler) modal._confirmHandler();
        });
    }
    if (modal) {
        modal.addEventListener('click', function(e) {
            if (e.target === modal) closeConfirmModal();
        });
        // Close button and cancel button already have onclick="closeConfirmModal()" in HTML
    }

    // --- Data from Blade ---
    const sectionsData = window.sectionsData || [];
    const rolesData = window.rolesData || [];

    const editModal = document.getElementById('accountEditModal');
    const editForm = document.getElementById('accountEditForm');
    const editError = document.getElementById('accountEditError');
    const passwordStep = document.getElementById('accountPasswordStep');
    const fieldsStep = document.getElementById('accountFieldsStep');
    const nextBtn = document.getElementById('accountEditNext');
    const saveBtn = document.getElementById('accountEditSave');
    const editFields = {
        first_name: document.getElementById('accountEditFirstName'),
        last_name: document.getElementById('accountEditLastName'),
        nickname: document.getElementById('accountEditNickname'),
        birthdate: document.getElementById('accountEditBirthdate'),
        email: document.getElementById('accountEditEmail'),
        username: document.getElementById('accountEditUsername'),
        position: document.getElementById('accountEditPosition'),
        section: document.getElementById('accountEditSection'),
        role: document.getElementById('accountEditRole'),
        password: document.getElementById('accountEditPassword'),
    };
    const textFieldData = {
        first_name: 'firstName',
        last_name: 'lastName',
        nickname: 'nickname',
        birthdate: 'birthdate',
        email: 'email',
        username: 'username',
        position: 'position',
    };
    let editingRow = null;
    let editingOriginal = null;

    function buildOptions(select, items, selectedValue) {
        select.innerHTML = items.map(item =>
            `<option value="${escapeHtml(item.value)}" ${String(selectedValue) === String(item.value) ? 'selected' : ''}>${escapeHtml(item.label)}</option>`
        ).join('');
    }

    function showEditError(message) {
        editError.textContent = message || '';
        editError.style.display = message ? 'block' : 'none';
    }

    function setEditStep(step) {
        const isPassword = step === 'password';
        fieldsStep.style.display = isPassword ? 'none' : 'block';
        passwordStep.style.display = isPassword ? 'block' : 'none';
        nextBtn.style.display = isPassword ? '' : 'none';
        saveBtn.style.display = isPassword ? 'none' : '';
        showEditError('');
        if (isPassword) editFields.password.focus();
    }

    function closeEditModal() {
        editModal.classList.remove('show');
        editForm.reset();
        editingRow = null;
    }

    function openEditModal(row) {
        editingRow = row;
        editingOriginal = {
            sectionId: row.dataset.sectionId || '',
            role: row.dataset.role,
        };
        Object.entries(textFieldData).forEach(([field, dataKey]) => {
            editingOriginal[field] = row.dataset[dataKey] || '';
            editFields[field].value = editingOriginal[field];
        });
        const name = row.querySelector('.account-name').textContent.trim();
        document.getElementById('accountEditName').textContent = name;
        buildOptions(editFields.section, [{ value: '', label: 'No Section' }].concat(
            sectionsData.map(s => ({ value: s.id, label: s.name }))
        ), editingOriginal.sectionId);
        buildOptions(editFields.role, rolesData.filter(r => r !== 'Pending' || r === editingOriginal.role)
            .map(r => ({ value: r, label: r })), editingOriginal.role);
        editFields.password.value = '';
        setEditStep('password');
        editModal.classList.add('show');
    }

    async function verifyPasswordAndContinue() {
        if (!editFields.password.value) {
            showEditError('Please enter your password to continue.');
            return;
        }

        nextBtn.disabled = true;
        try {
            const res = await fetch(window.verifyPasswordUrl, {
                method: 'POST',
                headers: {
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').content,
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify({ password: editFields.password.value })
            });
            const data = await res.json().catch(() => ({}));

            if (!res.ok) {
                const firstError = data.errors ? Object.values(data.errors)[0][0] : null;
                showEditError(firstError || data.message || `Error ${res.status}`);
                editFields.password.select();
                return;
            }

            setEditStep('fields');
        } catch (error) {
            showEditError('Failed to verify password. Please try again.');
        } finally {
            nextBtn.disabled = false;
        }
    }

    async function submitAccountEdit() {
        const userId = editingRow.dataset.userId;
        const newRole = editFields.role.value;
        const payload = {
            _method: 'PATCH',
            section_id: editFields.section.value,
            role: newRole,
            password: editFields.password.value,
        };
        Object.keys(textFieldData).forEach(field => {
            payload[field] = editFields[field].value.trim();
        });

        if (!payload.password) {
            showEditError('Please enter your password to confirm the changes.');
            return;
        }

        const isAdminTransfer = newRole === 'Admin' && editingOriginal.role !== 'Admin'
            && parseInt(userId) !== window.currentUserId && window.adminCount >= 1;
        if (isAdminTransfer) {
            const confirmed = await showConfirmModal({
                title: 'Transfer Administrative Role',
                message: 'Are you sure you want to pass the Administrative role to this user? You will lose admin privileges.',
                confirmText: 'Transfer',
                warning: 'This action cannot be undone.'
            });
            if (!confirmed) return;
            payload.confirm_admin_transfer = true;
        }

        saveBtn.disabled = true;
        saveBtn.innerHTML = '<i class="bi bi-hourglass-split"></i> Saving...';

        try {
            const res = await fetch(window.updateAccountUrl(userId), {
                method: 'POST',
                headers: {
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').content,
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify(payload)
            });
            const data = await res.json().catch(() => ({}));

            if (!res.ok) {
                const firstError = data.errors ? Object.values(data.errors)[0][0] : null;
                if (data.errors && data.errors.password) {
                    setEditStep('password');
                }
                showEditError(firstError || data.message || `Error ${res.status}`);
                return;
            }

            closeEditModal();
            showDynamicToast(data.message, 'success');

            if (data.admin_transferred) {
                setTimeout(() => { window.location.href = window.dashboardUrl; }, 1500);
            } else {
                setTimeout(() => location.reload(), 500);
            }
        } catch (error) {
            showEditError('Failed to update. Please try again.');
        } finally {
            saveBtn.disabled = false;
            saveBtn.innerHTML = '<i class="bi bi-check-lg"></i> Save changes';
        }
    }

    if (editModal) {
        nextBtn.addEventListener('click', verifyPasswordAndContinue);
        saveBtn.addEventListener('click', submitAccountEdit);
        editForm.addEventListener('submit', event => {
            event.preventDefault();
            if (passwordStep.style.display !== 'none') {
                verifyPasswordAndContinue();
            } else {
                submitAccountEdit();
            }
        });
        editModal.querySelectorAll('[data-account-edit-close]').forEach(el => el.addEventListener('click', closeEditModal));
        editModal.addEventListener('click', event => {
            if (event.target === editModal) closeEditModal();
        });
    }

    function handleEditClick(e) {
        const row = e.currentTarget.closest('.account-row');
        if (row) openEditModal(row);
    }

    function attachEditListeners() {
        document.querySelectorAll('.edit-row-btn').forEach(btn => {
            btn.removeEventListener('click', handleEditClick);
            btn.addEventListener('click', handleEditClick);
        });
    }

    attachEditListeners();

    // ================================
    // USER ARCHIVING & DECLINE CONFIRMATION
    // ================================
    document.querySelectorAll('.delete-user-form').forEach(form => {
        const btn = form.querySelector('.delete-row-btn');
        if (!btn) return;
        btn.addEventListener('click', async function(e) {
            e.preventDefault();
            const userName = form.dataset.userName || 'this user';
            const confirmed = await showConfirmModal({
                title: 'Confirm Archive',
                message: `Are you sure you want to archive "${userName}"?`,
                confirmText: 'Archive',
                warning: 'This account will be deactivated. You can activate it again from the user archive.'
            });
            if (confirmed) form.submit();
        });
    });

    document.querySelectorAll('.decline-user-form').forEach(form => {
        const btn = form.querySelector('button');
        if (!btn) return;
        btn.addEventListener('click', async (e) => {
            e.preventDefault();
            const userName = form.dataset.userName || 'this user';
            const confirmed = await showConfirmModal({
                title: 'Decline Request',
                message: `Are you sure you want to decline the account request for "${userName}"?`,
                confirmText: 'Decline',
                warning: 'This action cannot be undone.'
            });
            if (confirmed) form.submit();
        });
    });
});