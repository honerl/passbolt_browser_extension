/**
 * Passbolt ~ Open source password manager for teams
 * Copyright (c) Passbolt SA (https://www.passbolt.com)
 *
 * Licensed under GNU Affero General Public License version 3 of the or any later version.
 * For full copyright and license information, please see the LICENSE.txt
 * Redistributions of files must retain the above copyright notice.
 *
 * @copyright     Copyright (c) Passbolt SA (https://www.passbolt.com)
 * @license       https://opensource.org/licenses/AGPL-3.0 AGPL License
 * @link          https://www.passbolt.com Passbolt(tm)
 * @since         5.14.0
 */
import AbstractService from "passbolt-styleguide/src/shared/services/api/abstract/abstractService";
import PassboltResponseEntity from "passbolt-styleguide/src/shared/models/entity/apiService/PassboltResponseEntity";

const REQUEST_API_SERVICE_RESOURCE_NAME = "requests";

class RequestApiService extends AbstractService {
  /**
   * Constructor
   *
   * @param {ApiClientOptions} apiClientOptions
   * @public
   */
  constructor(apiClientOptions) {
    super(apiClientOptions, RequestApiService.RESOURCE_NAME);
  }

  /**
   * API Request Name
   *
   * @returns {string}
   * @public
   */
  static get RESOURCE_NAME() {
    return REQUEST_API_SERVICE_RESOURCE_NAME;
  }

  /**
   * Return the list of supported options for the contains option in API find operations
   *
   * @returns {Array<string>} list of supported option
   */
  static getSupportedContainOptions() {
    return ["Employees", "Employees.profile", "Reviewers", "Reviewers.profile"];
  }

  /**
   * Return the list of supported filters for in API find operations
   *
   * @returns {Array<string>} list of supported option
   */
  static getSupportedFiltersOptions() {
    return [];
  }

  /**
   * Return the list of supported sort options for in API find operations
   *
   * @returns {Array<string>} list of supported option
   */
  static getSupportedSortsOptions() {
    return ["Requests.application", "Requests.status", "Requests.created", "Requests.modified"];
  }

  /**
   * Get a request for a given id
   *
   * @param {string} id request uuid
   * @throws {Error} if API call fails, service unreachable, etc.
   * @throws {TypeError} if request id is not a valid uuid
   * @returns {Object} requestDto
   */
  async get(id) {
    this.assertValidId(id);
    const response = await this.apiClient.get(id);
    return response.body;
  }

  /**
   * Find all requests
   *
   * @param {Object} [contains] optional
   * @param {Object} [filters] optional
   * @param {Object} [pageOptions] optional pagination and sorting options
   * @returns {Promise<PassboltResponseEntity>}
   * @throws {Error} if options are invalid or API error
   * @public
   */
  async findAll(contains, filters, pageOptions) {
    contains = contains ? this.formatContainOptions(contains, RequestApiService.getSupportedContainOptions()) : null;
    filters = filters ? this.formatFilterOptions(filters, RequestApiService.getSupportedFiltersOptions()) : null;
    pageOptions = pageOptions
      ? this.formatPageOptions(pageOptions, RequestApiService.getSupportedSortsOptions())
      : null;
    const options = { ...contains, ...filters, ...pageOptions };
    const rawResponse = await this.apiClient.findAll(options);
    return new PassboltResponseEntity(rawResponse);
  }

  /**
   * Create a request using Passbolt API
   *
   * @param {Object} data
   * @returns {Promise<*>} Response body
   * @public
   */
  async create(data) {
    this.assertNonEmptyData(data);
    const response = await this.apiClient.create(data);
    return response.body;
  }

  /**
   * Update a request status using Passbolt API
   *
   * @param {String} requestId uuid
   * @param {Object} data
   * @returns {Promise<*>} Response body
   * @throw {TypeError} if request id is not a valid uuid
   * @public
   */
  async update(requestId, data) {
    this.assertValidId(requestId);
    this.assertNonEmptyData(data);
    const response = await this.apiClient.update(requestId, data);
    return response.body;
  }

  /**
   * Delete a request using Passbolt API
   *
   * @param {string} requestId uuid
   * @returns {Promise<*>} Response body
   * @throw {TypeError} if request id is not a valid uuid
   * @throw {ApiFetchError} if request cannot be deleted
   * @public
   */
  async delete(requestId) {
    this.assertValidId(requestId);
    const response = await this.apiClient.delete(requestId);
    return response.body;
  }
}

export default RequestApiService;
