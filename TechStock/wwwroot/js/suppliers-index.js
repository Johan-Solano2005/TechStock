// When the edit modal opens, fill its fields with the data of the clicked supplier
const editModal = /** @type {HTMLElement} */ (document.getElementById('editSupplierModal'));

/**
 * Finds an input of the edit modal by its id
 * @param {string} id
 * @returns {HTMLInputElement}
 */
function field(id) {
    return /** @type {HTMLInputElement} */ (document.getElementById(id));
}

editModal.addEventListener('show.bs.modal', function (event) {
    // relatedTarget is the button that triggered the modal (Bootstrap adds it to the event)
    const button = /** @type {HTMLElement} */ (/** @type {any} */ (event).relatedTarget);

    field('editId').value = button.getAttribute('data-id') ?? '';
    field('editName').value = button.getAttribute('data-name') ?? '';
    field('editEmail').value = button.getAttribute('data-email') ?? '';
    field('editPhone').value = button.getAttribute('data-phone') ?? '';
});
