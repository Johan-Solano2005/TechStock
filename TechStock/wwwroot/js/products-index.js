// Fill the edit modal with the data of the row whose Edit button opened it
const editModal = /** @type {HTMLElement} */ (document.getElementById('editProductModal'));

/**
 * Finds a field of the edit modal by its id.
 * Name, category, price and the hidden Id are inputs; the description is a textarea. Both have .value
 * @param {string} id
 * @returns {HTMLInputElement | HTMLTextAreaElement}
 */
function field(id) {
    return /** @type {HTMLInputElement | HTMLTextAreaElement} */ (document.getElementById(id));
}

editModal.addEventListener('show.bs.modal', function (event) {
    // relatedTarget is the button that triggered the modal (Bootstrap adds it to the event)
    const button = /** @type {HTMLElement} */ (/** @type {any} */ (event).relatedTarget);

    field('editId').value = button.getAttribute('data-id') ?? '';
    field('editName').value = button.getAttribute('data-name') ?? '';
    field('editCategory').value = button.getAttribute('data-category') ?? '';
    field('editDescription').value = button.getAttribute('data-description') ?? '';
    field('editPrice').value = button.getAttribute('data-price') ?? '';

    // The checkbox is the only field that uses .checked instead of .value
    const active = /** @type {HTMLInputElement} */ (document.getElementById('editActive'));
    active.checked = button.getAttribute('data-active') === 'true';
});

// The "Show inactive products" checkbox sits inside a GET form: when it changes, the form is sent,
// and the controller reads showInactive from the URL. This replaces the old onchange="..." attribute
const showInactive = /** @type {HTMLInputElement} */ (document.getElementById('showInactive'));

showInactive.addEventListener('change', function () {
    // .form is the form that contains the checkbox (it can be null if the input is outside any form)
    showInactive.form?.submit();
});
