/**
 * Prodesign CAD - Dashboard JavaScript
 */

(function() {
    'use strict';

    // Create Project Modal
    const createProjectBtn = document.getElementById('createProjectBtn');
    const emptyCreateBtn = document.getElementById('emptyCreateBtn');
    const createProjectModal = document.getElementById('createProjectModal');
    const closeModalBtn = document.getElementById('closeModalBtn');
    const cancelBtn = document.getElementById('cancelBtn');
    const createProjectForm = document.getElementById('createProjectForm');

    // Delete Project Modal
    const deleteConfirmModal = document.getElementById('deleteConfirmModal');
    const closeDeleteModalBtn = document.getElementById('closeDeleteModalBtn');
    const cancelDeleteBtn = document.getElementById('cancelDeleteBtn');
    const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');

    let projectIdToDelete = null;

    // Open Create Modal
    function openCreateModal() {
        if (createProjectModal) {
            createProjectModal.hidden = false;
            createProjectModal.classList.add('visible');
            document.body.style.overflow = 'hidden';

            const nameInput = document.getElementById('projectName');
            if (nameInput) {
                setTimeout(() => nameInput.focus(), 100);
            }
        }
    }

    // Close Create Modal
    function closeCreateModal() {
        if (createProjectModal) {
            createProjectModal.classList.remove('visible');
            document.body.style.overflow = '';
            setTimeout(() => {
                createProjectModal.hidden = true;
                if (createProjectForm) createProjectForm.reset();
            }, 240);
        }
    }

    // Open Delete Modal
    function openDeleteModal(projectId) {
        projectIdToDelete = projectId;
        if (deleteConfirmModal) {
            deleteConfirmModal.hidden = false;
            deleteConfirmModal.classList.add('visible');
            document.body.style.overflow = 'hidden';
        }
    }

    // Close Delete Modal
    function closeDeleteModal() {
        projectIdToDelete = null;
        if (deleteConfirmModal) {
            deleteConfirmModal.classList.remove('visible');
            document.body.style.overflow = '';
            setTimeout(() => {
                deleteConfirmModal.hidden = true;
            }, 240);
        }
    }

    // Event Listeners - Create Modal
    createProjectBtn?.addEventListener('click', openCreateModal);
    emptyCreateBtn?.addEventListener('click', openCreateModal);
    closeModalBtn?.addEventListener('click', closeCreateModal);
    cancelBtn?.addEventListener('click', closeCreateModal);

    createProjectModal?.addEventListener('click', (e) => {
        if (e.target === createProjectModal) {
            closeCreateModal();
        }
    });

    // Event Listeners - Delete Modal
    closeDeleteModalBtn?.addEventListener('click', closeDeleteModal);
    cancelDeleteBtn?.addEventListener('click', closeDeleteModal);

    deleteConfirmModal?.addEventListener('click', (e) => {
        if (e.target === deleteConfirmModal) {
            closeDeleteModal();
        }
    });

    // Delete button clicks
    document.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const projectId = btn.dataset.projectId;
            if (projectId) {
                openDeleteModal(projectId);
            }
        });
    });

    // Confirm delete
    confirmDeleteBtn?.addEventListener('click', async () => {
        if (!projectIdToDelete) return;

        confirmDeleteBtn.disabled = true;
        confirmDeleteBtn.textContent = 'Deleting...';

        try {
            const csrfToken = document.querySelector('meta[name="_csrf"]')?.content;
            const csrfHeader = document.querySelector('meta[name="_csrf_header"]')?.content;

            const headers = {
                'Content-Type': 'application/json',
            };

            if (csrfToken && csrfHeader) {
                headers[csrfHeader] = csrfToken;
            }

            const response = await fetch(`/api/project/${projectIdToDelete}`, {
                method: 'DELETE',
                headers,
                credentials: 'same-origin',
            });

            if (response.ok) {
                const card = document.querySelector(`[data-project-id="${projectIdToDelete}"]`)?.closest('.project-card');
                if (card) {
                    card.style.opacity = '0';
                    card.style.transform = 'scale(0.95)';
                    setTimeout(() => {
                        card.remove();
                        checkEmptyState();
                    }, 240);
                }
                closeDeleteModal();
            } else {
                const data = await response.json();
                alert(data.message || 'Failed to delete project');
            }
        } catch (error) {
            console.error('Delete failed:', error);
            alert('Failed to delete project');
        } finally {
            confirmDeleteBtn.disabled = false;
            confirmDeleteBtn.textContent = 'Delete Project';
        }
    });

    // Check if grid is empty and show empty state
    function checkEmptyState() {
        const projectGrid = document.querySelector('.project-grid');
        const emptyState = document.querySelector('.empty-state');

        if (projectGrid && emptyState) {
            const cards = projectGrid.querySelectorAll('.project-card');
            if (cards.length === 0) {
                projectGrid.style.display = 'none';
                emptyState.style.display = 'flex';
            }
        }
    }

    // Keyboard navigation
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (createProjectModal && !createProjectModal.hidden) {
                closeCreateModal();
            }
            if (deleteConfirmModal && !deleteConfirmModal.hidden) {
                closeDeleteModal();
            }
        }
    });

})();
