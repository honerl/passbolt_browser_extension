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
import CreateRequestService from "../../service/request/createRequestService";

class CreateRequestController {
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
    this.createRequestService = new CreateRequestService(apiClientOptions);
  }

  /**
   * Wrapper of exec to catch errors as expected by the content code
   *
   * @param {Object} requestDto
   * @return {Promise<void>}
   */
  async _exec(requestDto) {
    try {
      const result = await this.exec(requestDto);
      this.worker.port.emit(this.requestId, "SUCCESS", result);
    } catch (error) {
      console.error(error);
      this.worker.port.emit(this.requestId, "ERROR", error);
    }
  }

  /**
   * Create a new request
   *
   * @param {Object} requestDto
   * @return {Promise<Object>}
   */
  async exec(requestDto) {
    return this.createRequestService.create(requestDto);
  }
}

export default CreateRequestController;
