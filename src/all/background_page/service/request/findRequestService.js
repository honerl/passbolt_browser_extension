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

class FindRequestService {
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
   * Find a request by id
   *
   * @param {string} requestId
   * @returns {Promise<Object>} request DTO
   * @public
   */
  async findOne(requestId) {
    return this.requestApiService.get(requestId);
  }
}

export default FindRequestService;
