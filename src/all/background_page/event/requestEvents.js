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
import CreateRequestController from "../controller/request/createRequestController";
import FindRequestsController from "../controller/request/findRequestsController";
import FindRequestController from "../controller/request/findRequestController";
import UpdateRequestStatusController from "../controller/request/updateRequestStatusController";
import DeleteRequestController from "../controller/request/deleteRequestController";

const listen = function (worker, apiClientOptions) {
  worker.port.on("passbolt.requests.create", async (requestId, requestDto) => {
    const controller = new CreateRequestController(worker, requestId, apiClientOptions);
    controller._exec(requestDto);
  });

  worker.port.on("passbolt.requests.find-all", async (requestId, pageOptions) => {
    const controller = new FindRequestsController(worker, requestId, apiClientOptions);
    controller._exec(pageOptions);
  });

  worker.port.on("passbolt.requests.find-one", async (requestId, id) => {
    const controller = new FindRequestController(worker, requestId, apiClientOptions);
    controller._exec(id);
  });

  worker.port.on("passbolt.requests.update-status", async (requestId, id, status) => {
    const controller = new UpdateRequestStatusController(worker, requestId, apiClientOptions);
    controller._exec(id, status);
  });

  worker.port.on("passbolt.requests.delete", async (requestId, id) => {
    const controller = new DeleteRequestController(worker, requestId, apiClientOptions);
    controller._exec(id);
  });
};

export const RequestEvents = { listen };
