// Form of the technical itineraries (Vue, in-DOM template of
// planning/technical_itineraries/_form). The intervention templates are
// ordered by drag and drop (SortableJS on the templates-list ref).
import _ from 'lodash';
import Sortable from 'sortablejs';
import { Turbo } from '@hotwired/turbo-rails';
import { mount } from 'planning/vue_app';

function emptyTemplate(position, aid) {
    return {
        id: null,
        _destroy: null,
        position,
        day_between_intervention: 0,
        intervention_template_id: null,
        procedure_name: null,
        intervention_template_name: null,
        plant_density: 4000,
        is_planting: false,
        is_harvesting: false,
        plantingDelay: 0,
        aid,
        duration: 0,
        dont_divide_duration: false,
        parent_hash: null,
        reference_hash: null,
        toUpdate: null,
        maxValue: null,
    };
}

export function setUp(element) {
    const itinerary = JSON.parse(element.dataset.itinerary);
    const templates = JSON.parse(element.dataset.itineraryTemplatesAttributes);
    let aid = 0;
    templates.forEach((attribute) => {
        attribute._destroy = null;
        attribute.aid = aid;
        attribute.plantingDelay = 0;
        aid += 1;
    });
    itinerary.itinerary_templates_attributes = templates;
    itinerary.is_linked_to_production = JSON.parse(element.dataset.isLinkedToProduction);

    const lastTemplate = _.maxBy(templates, (template) => template.position);
    const firstPosition = lastTemplate ? lastTemplate.position + 1 : 0;

    const form = element.closest('form') || element;
    mount(form, {
        data: {
            itinerary,
            new_template: emptyTemplate(firstPosition, aid),
            openModal: false,
            editedTemplate: null,
            errors: [],
            modalValue: { time: 0, dont_divide_duration: false },
            activityIsDisabled: false,
        },
        created() {
            this.updatePlantationDelay();
            this.disableActivity();
        },
        mounted() {
            const list = this.$refs.templates;
            if (!list || this.isLinkedToProduction()) return;
            this.sortable = Sortable.create(list, {
                onMove: (event) => this.checkMove(event),
                onUpdate: (event) => {
                    // Vue renders the new order from the positions
                    const { item, from, oldIndex } = event;
                    item.remove();
                    from.insertBefore(item, from.children[oldIndex] || null);
                    this.dragedItem(event);
                },
            });
        },
        beforeDestroy() {
            if (this.sortable) this.sortable.destroy();
        },
        methods: {
            checkMove(event) {
                const template = this.findTemplateByPosition(Number(event.dragged.getAttribute('position')));
                return !!template && template.parent_hash == null;
            },
            dragedItem(event) {
                const template = this.findTemplateByPosition(Number(event.item.getAttribute('position')));
                let position = event.newIndex;
                const ordered = this.orderedTemplates();

                if (position > event.oldIndex) {
                    _.filter(ordered, (t) => t.position <= position && t.position > template.position)
                        .forEach((t) => { t.position -= 1; });
                } else {
                    _.filter(ordered, (t) => t.position >= position).forEach((t) => {
                        position += 1;
                        t.position = position;
                    });
                }
                template.position = event.newIndex;

                const nextTemplates = _.filter(this.orderedTemplates(), (t) => t.position > template.position);
                if (nextTemplates.length > 0) {
                    const nextTemplate = nextTemplates[0];
                    if (event.newIndex > event.oldIndex) {
                        this.updateOldNextTemplateDays(template, event.oldIndex);
                    } else {
                        this.updateOldNextTemplateDays(template, event.oldIndex + 2);
                    }
                    template.day_between_intervention = null;
                    if (template.position > 0) {
                        template.maxValue = nextTemplate.day_between_intervention;
                        template.toUpdate = true;
                        this.setSortableOption('disabled', true);
                    } else {
                        this.updatePlantationDelay();
                    }
                    this.updatePosition();
                }
            },
            validTemplateUpdate(template) {
                const nextTemplate = this.findTemplateByPosition(template.position + 1);
                if (template.day_between_intervention == null || template.day_between_intervention === ''
                    || parseInt(template.day_between_intervention, 10) > parseInt(template.maxValue, 10)) return;

                if (nextTemplate !== undefined) {
                    nextTemplate.day_between_intervention -= parseInt(template.day_between_intervention, 10);
                }
                template.maxValue = null;
                template.toUpdate = false;

                if (template.reference_hash != null) {
                    const recurring = [].concat(this.$refs[`recurring_${template.aid}`] || [])[0];
                    if (recurring) {
                        this.duplicateTemplate({
                            template,
                            templates: this.getTemplates(),
                            repeteTimes: recurring.repeteTimes,
                            repeteInterval: recurring.repeteInterval,
                        });
                    }
                }
                this.setSortableOption('disabled', false);
                this.updatePlantationDelay();
            },
            updateItem(response) {
                this.new_template.intervention_template_name = response.item.name;
                this.new_template.is_planting = response.item.is_planting;
                this.new_template.is_harvesting = response.item.is_harvesting;
                this.new_template.procedure_name = response.item.procedure_name;
            },
            addTemplate(event) {
                if (this.new_template.intervention_template_id && this.new_template.intervention_template_name) {
                    this.manageTemplates(event);
                }
            },
            manageTemplates(event) {
                const actives = _.filter(this.getTemplates(), { _destroy: null });
                const link = event.target.closest('[data-second-harvesting-template-error]') || event.target;
                if (!this.new_template.is_planting && !this.new_template.is_harvesting) {
                    this.setNewTemplate(true);
                    this.errors = [];
                    return;
                }
                if (this.new_template.is_planting) {
                    if (this.findPlantingTemplateIndex(actives) < 0) {
                        this.setNewTemplate(true);
                        this.errors = [];
                    } else {
                        this.errors = [link.dataset.secondPlantingTemplateError];
                    }
                    return;
                }
                if (this.canAddHarvestingTemplate()) {
                    this.editedTemplate = null;
                    this.openModal = true;
                    this.errors = [];
                } else {
                    this.errors = [link.dataset.secondHarvestingTemplateError];
                }
            },
            updateHarvestingTemplateDuration() {
                const dontDivide = this.modalValue.dont_divide_duration;
                const time = dontDivide ? 0 : this.modalValue.time;
                if (this.editedTemplate) {
                    this.editedTemplate.duration = time;
                    this.editedTemplate.dont_divide_duration = dontDivide;
                } else if (this.canAddHarvestingTemplate()) {
                    this.new_template.duration = time;
                    this.new_template.dont_divide_duration = dontDivide;
                    this.setNewTemplate(true);
                }
                this.editedTemplate = null;
                this.modalValue.time = 0;
                this.modalValue.dont_divide_duration = false;
                this.openModal = false;
            },
            canAddHarvestingTemplate() {
                const actives = _.filter(this.getTemplates(), { _destroy: null });
                if (this.new_template.is_harvesting && this.findHarvestingTemplateIndex(actives) < 0) return true;
                return _.filter(this.getTemplates(), { _destroy: null, is_harvesting: true, procedure_name: this.new_template.procedure_name }).length === 0;
            },
            setNewTemplate(updatePosition) {
                this.getTemplates().push(this.new_template);
                const last = _.maxBy(_.filter(this.getTemplates(), { _destroy: null }), (t) => t.position);
                aid += 1;
                this.new_template = emptyTemplate(last ? last.position + 1 : 0, aid);
                if (updatePosition) this.updatePosition();
                this.updatePlantationDelay();
                this.disableActivity();
            },
            removeParentTemplate(position) {
                const template = this.findTemplateByPosition(position);
                this.removeTemplate(position);
                if (template.reference_hash != null) {
                    _.filter(this.getTemplates(), { parent_hash: template.reference_hash })
                        .forEach((t) => this.removeTemplate(t.position));
                }
            },
            removeTemplate(position) {
                const template = this.findTemplateByPosition(position);
                // The next template gets the delay of the removed one
                const nextTemplate = this.findTemplateByPosition(template.position + 1);
                if (nextTemplate !== undefined && nextTemplate.aid !== template.aid) {
                    nextTemplate.day_between_intervention = Number(nextTemplate.day_between_intervention) + Number(template.day_between_intervention);
                }
                if (template.id == null) {
                    this.getTemplates().splice(this.findTemplateIndexByPosition(position), 1);
                } else {
                    template.position = null;
                    template._destroy = '1';
                }
                this.disableActivity();
                this.updatePosition();
            },
            saveItineraty() {
                const payload = { technical_itinerary: this.itinerary };
                const request = this.itinerary.id == null
                    ? this.$http.post('/planning/technical_itineraries', payload)
                    : this.$http.put(`/planning/technical_itineraries/${this.itinerary.id}`, payload);
                request.then((response) => {
                    Turbo.visit(`/planning/technical_itineraries/${response.body.id}`);
                }, (response) => {
                    this.errors = [].concat(response.data || []);
                });
            },
            getTemplates() {
                return this.itinerary.itinerary_templates_attributes;
            },
            findTemplateByPosition(position) {
                return this.getTemplates().find((template) => template.position === position);
            },
            findTemplateIndexByPosition(position) {
                return this.getTemplates().findIndex((template) => template.position === position);
            },
            findHarvestingTemplateIndex(templates) {
                return templates.findIndex((template) => template.is_harvesting);
            },
            findPlantingTemplateIndex(templates) {
                return templates.findIndex((template) => template.is_planting);
            },
            updatePosition() {
                const actives = _.filter(this.orderedTemplates(), { _destroy: null });
                if (actives.length === 0) return;
                actives[0].day_between_intervention = 0;
                actives.forEach((template, index) => { template.position = index; });
            },
            orderedTemplates() {
                return _.orderBy(this.getTemplates(), 'position');
            },
            updatePlantationDelay() {
                const ordered = _.filter(this.orderedTemplates(), { _destroy: null });
                const plantingIndex = this.findPlantingTemplateIndex(ordered);
                if (plantingIndex < 0) {
                    ordered.forEach((template) => { template.plantingDelay = '-'; });
                    return;
                }
                let number = 0;
                let plantingPassed = false;
                ordered.forEach((template) => {
                    if (!plantingPassed) number += Number(template.day_between_intervention);
                    if (template.is_planting) plantingPassed = true;
                });
                plantingPassed = false;
                ordered.forEach((template) => {
                    if (template.is_planting) {
                        plantingPassed = true;
                        number = 0;
                    }
                    if (plantingPassed) {
                        if (!template.is_planting) {
                            number += Number(template.day_between_intervention);
                            template.plantingDelay = number;
                        }
                    } else {
                        number -= Number(template.day_between_intervention);
                        template.plantingDelay = -number;
                    }
                });
            },
            editTiming(template) {
                this.editedTemplate = template;
                this.modalValue.time = template.duration;
                this.modalValue.dont_divide_duration = template.dont_divide_duration;
                this.openModal = true;
            },
            duplicateTemplate(response) {
                this.$http.post('/planning/technical_itineraries/duplicate_intervention', { response, templates: this.getTemplates() })
                    .then((result) => {
                        this.itinerary.itinerary_templates_attributes = result.data;
                        const maxAid = _.maxBy(this.getTemplates(), (template) => template.aid).aid;
                        aid = maxAid + 1;
                        this.new_template.aid = aid;
                        this.updatePosition();
                        this.updatePlantationDelay();
                    });
            },
            updateOldNextTemplateDays(template, oldIndex) {
                const oldNextTemplate = this.findTemplateByPosition(oldIndex);
                if (oldNextTemplate !== undefined) {
                    oldNextTemplate.day_between_intervention = parseInt(template.day_between_intervention, 10) + parseInt(oldNextTemplate.day_between_intervention, 10);
                }
            },
            setSortableOption(name, value) {
                if (this.sortable) this.sortable.option(name, value);
            },
            disableActivity() {
                if (this.itinerary.activity_id != null) this.activityIsDisabled = true;
            },
            isLinkedToProduction() {
                return this.itinerary.is_linked_to_production;
            },
        },
    });
}
