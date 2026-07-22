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
import FindRequestsService from "../../service/request/findRequestsService";

class FindRequestsController {
  /**
   * Constructor
   *
   * @param {Worker} worker
   * @param {string} requestId
   * @param {ApiClientOptions} apiClientOptions
   * @public
   */
  constructor(worker, requestId, apiClientOptions) {
    this.worker = worker;
    this.requestId = requestId;
    this.findRequestsService = new FindRequestsService(apiClientOptions);
  }

  /**
   * Wrapper of exec to catch errors as expected by the content code
   *
   * @param {Object} [pageOptions] optional pagination and sorting options
   * @return {Promise<void>}
   */
  async _exec(pageOptions) {
    try {
      const result = await this.exec(pageOptions);
      this.worker.port.emit(this.requestId, "SUCCESS", result);
    } catch (error) {
      console.error(error);
      this.worker.port.emit(this.requestId, "ERROR", error);
    }
  }

  /**
   * Find all requests
   *
   * @param {Object} [pageOptions] optional pagination and sorting options
   * @return {Promise<PassboltResponseEntity>}
   */
  async exec(pageOptions) {
    return this.findRequestsService.findAll(pageOptions);
  }
}

export default FindRequestsController;
