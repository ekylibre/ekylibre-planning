# frozen_string_literal: true

require 'test_helper'

module Planning
  class TechnicalItinerariesControllerTest < Ekylibre::Testing::ApplicationControllerTestCase::WithFixtures
    setup_sign_in

    setup do
      # The lists show the itineraries of the current campaign of the user
      @campaign = @user.current_campaign
      @activity = Activity.where(family: :plant_farming).first
      @technical_itinerary = TechnicalItinerary.create!(name: 'Wheat itinerary', campaign: @campaign, activity: @activity)
    end

    test 'index' do
      get :index
      assert_response :success
    end

    test 'list' do
      get :list
      assert_response :success
      assert_includes response.body, @technical_itinerary.name
    end

    test 'new' do
      get :new
      assert_response :success
    end

    test 'show' do
      get :show, params: { id: @technical_itinerary.id }
      assert_response :success
    end

    test 'edit' do
      get :edit, params: { id: @technical_itinerary.id }
      assert_response :success
    end

    # The form sends the itinerary in JSON (planning/technical_itinerary_form)
    test 'update' do
      patch :update, params: { id: @technical_itinerary.id, technical_itinerary: { name: 'Renamed itinerary' } }, format: :json
      assert_response :success
      assert_equal 'Renamed itinerary', @technical_itinerary.reload.name
    end

    test 'destroy' do
      assert_difference('TechnicalItinerary.count', -1) do
        delete :destroy, params: { id: @technical_itinerary.id }
      end
    end
  end
end
