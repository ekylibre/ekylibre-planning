// Form of the intervention templates (Vue, in-DOM template of
// planning/intervention_templates/_form)
import _ from 'lodash';
import { Turbo } from '@hotwired/turbo-rails';
import { mount } from 'planning/vue_app';
import { getJSON } from 'planning/http';

export function setUp(element) {
    const template = JSON.parse(element.dataset.template);
    const productParameters = JSON.parse(element.dataset.productParametersAttributes);
    productParameters.forEach((parameter, index) => {
        parameter._destroy = null;
        parameter.id_number = index;
        parameter.showList = false;
    });
    template.product_parameters_attributes = productParameters;

    const associations = JSON.parse(element.dataset.associationActivitiesAttributes);
    associations.forEach((association) => {
        association._destroy = null;
        association.errors = null;
    });
    template.association_activities_attributes = associations;

    const form = element.closest('form') || element;
    const vm = mount(form, {
        data: {
            template,
            procedure_names: JSON.parse(element.dataset.procedureNames),
            activitiesList: [],
            productList: [],
            errors: [],
        },
        created() {
            if (this.template.association_activities_attributes.length === 0) this.addAssociation();
        },
        methods: {
            addParameter(procedure) {
                this.template.product_parameters_attributes.push({
                    id: null,
                    quantity: 0,
                    unit: procedure.is_tool_or_doer ? 'unit' : null,
                    product_name: '',
                    _destroy: null,
                    productList: [],
                    showList: false,
                    procedure,
                    product_nature_id: '',
                    product_nature_variant_id: '',
                    // number to identify the element in the array
                    id_number: this.template.product_parameters_attributes.length,
                });
            },
            addAssociation() {
                if (!this.canAddAssociation()) return;
                this.template.association_activities_attributes.push({
                    id: null, activity_label: '', activity_id: null, _destroy: null, showList: false, errors: null,
                });
            },
            canAddAssociation() {
                const actives = _.filter(this.template.association_activities_attributes, { _destroy: null });
                if (actives.length === 0) return true;
                return !['', null].includes(actives[actives.length - 1].activity_id);
            },
            canRemoveAssociation() {
                return _.filter(this.template.association_activities_attributes, { _destroy: null }).length > 1;
            },
            removeAssociation(index) {
                const association = this.template.association_activities_attributes[index];
                if (association.id == null) {
                    this.template.association_activities_attributes.splice(index, 1);
                } else {
                    association._destroy = '1';
                }
            },
            updateAssociation(response) {
                this.template.association_activities_attributes[response.aid].showList = false;
            },
            listOfActivities(index) {
                const association = this.template.association_activities_attributes[index];
                this.$http.get('/backend/activities/unroll', { params: { q: association.activity_label } }).then((response) => {
                    this.activitiesList = response.body;
                    association.showList = true;
                }, (response) => console.log(response));
            },
            removeParameter(idNumber) {
                const parameter = this.template.product_parameters_attributes[idNumber];
                if (parameter.id == null) {
                    this.template.product_parameters_attributes.splice(idNumber, 1);
                    this.updateParameterIdNumber();
                } else {
                    parameter._destroy = '1';
                }
            },
            updateParameterIdNumber() {
                this.template.product_parameters_attributes.forEach((parameter, index) => {
                    parameter.id_number = index;
                });
            },
            // Debounced: waits for the user to finish typing
            completeDropdown: _.debounce(function completeDropdown(index, procedure) {
                const parameter = this.attributesForProcedure(procedure)[index];
                getJSON('/backend/products/search_variants/search_by_expression', {
                    keep: true,
                    scope: procedure.expression.of_expression,
                    q: parameter.product_name,
                    max: 80,
                    is_tool_or_doer: procedure.is_tool_or_doer,
                }).then((data) => {
                    this.productList = data;
                    parameter.showList = true;
                }, () => console.log('error'));
            }, 300),
            newAddMarkInDropdown(index, procedure, productLabel) {
                const parameter = this.attributesForProcedure(procedure)[index];
                const mark = document.createElement('mark');
                mark.textContent = parameter.product_name.toUpperCase();
                const label = document.createElement('span');
                label.textContent = productLabel;
                return label.innerHTML.replace(new RegExp(_.escapeRegExp(parameter.product_name), 'i'), mark.outerHTML);
            },
            updateProduct(index, procedure, id, name) {
                const parameter = this.attributesForProcedure(procedure)[index];
                if (!parameter) return;
                parameter.product_name = name;
                parameter.showList = false;
                parameter.product_nature_variant_id = id;
            },
            closeChoice(index) {
                const parameter = this.template.product_parameters_attributes[index];
                if (parameter.showList) parameter.showList = false;
            },
            closeAllModal() {
                this.template.product_parameters_attributes.forEach((parameter) => { parameter.showList = false; });
                this.template.association_activities_attributes.forEach((association) => { association.showList = false; });
            },
            // Attributes of a procedure
            attributesForProcedure(procedure) {
                return this.template.product_parameters_attributes.filter((parameter) => parameter.procedure.type === procedure.type);
            },
            saveTemplate() {
                const payload = { intervention_template: this.template };
                const request = this.template.id == null
                    ? this.$http.post('/planning/intervention_templates', payload)
                    : this.$http.put(`/planning/intervention_templates/${this.template.id}`, payload);
                request.then((response) => {
                    Turbo.visit(`/planning/intervention_templates/${response.body.id}`);
                }, (response) => {
                    this.errors = response.data || [];
                });
            },
            updateUnit(procedure, index, event) {
                this.attributesForProcedure(procedure)[index].unit = event.target.value;
            },
            // Disables the submit button
            canSubmitForm() {
                const actives = _.filter(this.template.association_activities_attributes, { _destroy: null });
                const withoutActivity = _.filter(actives, { activity_id: null });
                const withActivity = _.reject(actives, { activity_id: null });
                if (withActivity.length > 0 && withoutActivity.length > 0) {
                    withoutActivity.forEach((association) => { association.errors = ''; });
                    return true;
                }
                withActivity.forEach((association) => { association.errors = null; });
                return false;
            },
        },
    });

    vm.$el.addEventListener('click', () => vm.closeAllModal());
}
