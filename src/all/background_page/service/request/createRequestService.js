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
import RequestApiService from "../api/request/requestApiService";

class CreateRequestService {
  /**
   * Constructor
   *
   * @param {ApiClientOptions} apiClientOptions
   * @public
   */
  constructor(apiClientOptions) {
    this.requestApiService = new RequestApiService(apiClientOptions);
  }

  /**
   * Create a new request
   *
   * @param {Object} requestDto
   * @returns {Promise<Object>} created request DTO
   * @public
   */
  async create(requestDto) {
    return this.requestApiService.create(requestDto);
  }
}

export default CreateRequestService;
