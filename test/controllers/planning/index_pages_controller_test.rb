# frozen_string_literal: true

require 'test_helper'

module Planning
  # The main pages of the plugin render for a signed in user
  class InterventionTemplatesControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    setup_sign_in

    test 'index' do
      get :index
      assert_response :success
    end

    # The form of a template is opened for a procedure
    test 'new' do
      get :new, params: { procedure_name: 'sowing' }
      assert_response :success
    end
  end

  class ScenariosControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    setup_sign_in

    test 'index' do
      get :index
      assert_response :success
    end
  end

  class LoadPlansControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    setup_sign_in

    test 'index' do
      get :index
      assert_response :success
    end
  end

  class SchedulingsControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    setup_sign_in

    test 'index' do
      get :index
      assert_response :success
    end
  end
end
