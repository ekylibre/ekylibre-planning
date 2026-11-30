// Intervention form (detailed intervention of a proposal): warns when the
// target already has a planned intervention of the procedure
import { on } from 'lib/dom';
import { getJSON } from 'planning/http';

const TARGETS = ['cultivation', 'plant', 'land_parcel', 'zone']
    .map((name) => `.nested-parameters .nested-${name} .intervention_targets_product .selector-search`)
    .join(', ');

function removeWarnings(block) {
    block.querySelectorAll('.is-planned-intervention-error').forEach((element) => element.remove());
}

function checkPlannedIntervention(input) {
    const nature = document.querySelector('.intervention_nature input[type="hidden"]');
    if (nature && nature.value === 'request') return;
    const selector = input.closest('.selector');
    const value = selector && selector.querySelector('.selector-value');
    if (!value || !value.value) return;
    const block = input.closest('.nested-product-parameter');
    if (!block) return;
    const productType = block.querySelector('.land-parcel-plant-selector input[type="radio"]:checked');
    const procedure = document.getElementById('intervention_procedure_name');
    getJSON(`/planning/interventions/product_planning/${value.value}/is_planned_intervention`, {
        procedure_name: procedure ? procedure.value : '',
        product_type: productType ? productType.value : undefined,
    }).then((data) => {
        const controls = block.querySelector('.intervention_targets_product .field-controls');
        if (!controls) return;
        removeWarnings(controls);
        if (data && data.error_message) {
            const warning = document.createElement('span');
            warning.className = 'invalid-feedback is-planned-intervention-error';
            warning.textContent = data.error_message;
            controls.append(warning);
        }
    });
}

on(document, 'change', '.nested-parameters .nested-cultivation .land-parcel-plant-selector', (event, element) => {
    const block = element.closest('.nested-cultivation');
    if (block) removeWarnings(block);
});

on(document, 'selector:change', TARGETS, (event, input) => checkPlannedIntervention(input));
