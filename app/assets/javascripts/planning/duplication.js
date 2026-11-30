// Duplication of intervention templates (list action) and of technical
// itineraries (toolbar): the modal comes as a Turbo Stream
import { on } from 'lib/dom';
import { showModal } from 'lib/ekylibre_modal';
import { turboStream } from 'lib/http';
import { Turbo } from '@hotwired/turbo-rails';

function openModal(event, link) {
    event.preventDefault();
    event.stopPropagation();
    if (link.classList.contains('disabled') || link.getAttribute('disabled')) return;
    const modalId = link.dataset.planningModal;
    turboStream(link.getAttribute('href'))
        .then(() => showWhenRendered(modalId))
        .catch((error) => console.log(error));
}

// The stream is rendered on the next repaint
function showWhenRendered(id, tries = 50) {
    const modal = document.getElementById(id);
    if (modal) {
        showModal(modal);
    } else if (tries > 0) {
        setTimeout(() => showWhenRendered(id, tries - 1), 20);
    }
}

// Capture: before the links are followed by Turbo or the list actions
document.addEventListener('click', (event) => {
    const link = event.target instanceof Element && event.target.closest('.btn-duplication_list, #duplicate_technical_itinerary');
    if (!link) return;
    link.dataset.planningModal = link.id === 'duplicate_technical_itinerary' ? 'campaign_of_duplicate_technical_itinerary' : 'duplicate_intervention_templates';
    openModal(event, link);
}, true);

// Selection of the intervention templates of a duplicated itinerary
export function setUpItineraryDuplication(modal) {
    showModal(modal);
    // Cancelled: back to the duplicated itinerary
    on(modal, 'hide.bs.modal', () => {
        if (document.referrer) Turbo.visit(document.referrer); else window.history.back();
    });
}
