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
import { enableFetchMocks } from "jest-fetch-mock";
import { mockApiResponse, mockApiResponseError } from "../../../../../test/mocks/mockApiResponse";
import FindRequestController from "./findRequestController";
import FindRequestService from "../../service/request/findRequestService";
import { defaultApiClientOptions } from "passbolt-styleguide/src/shared/lib/apiClient/apiClientOptions.test.data";
import { v4 as uuidv4 } from "uuid";

beforeEach(() => {
  jest.clearAllMocks();
  enableFetchMocks();
});

describe("FindRequestController", () => {
  describe("::_exec", () => {
    it("should emit SUCCESS with the request DTO on success", async () => {
      expect.assertions(2);
      const requestId = uuidv4();
      const requestDto = { id: requestId, application: "Test App", status: "pending" };
      fetch.doMockOnceIf(/requests\/.*\.json/, () => mockApiResponse(requestDto));

      const worker = { port: { emit: jest.fn() } };
      const controllerRequestId = uuidv4();
      const controller = new FindRequestController(worker, controllerRequestId, defaultApiClientOptions());
      await controller._exec(requestId);

      expect(worker.port.emit).toHaveBeenCalledWith(
        controllerRequestId,
        "SUCCESS",
        expect.objectContaining(requestDto),
      );
      expect(fetch).toHaveBeenCalledTimes(1);
    });

    it("should emit ERROR on failure", async () => {
      expect.assertions(2);
      fetch.doMockOnceIf(/requests\/.*\.json/, () => mockApiResponseError(404, "Not Found"));

      const worker = { port: { emit: jest.fn() } };
      const controllerRequestId = uuidv4();
      const controller = new FindRequestController(worker, controllerRequestId, defaultApiClientOptions());
      await controller._exec(uuidv4());

      expect(worker.port.emit).toHaveBeenCalledWith(controllerRequestId, "ERROR", expect.anything());
      expect(fetch).toHaveBeenCalledTimes(1);
    });
  });

  describe("::exec", () => {
    it("should delegate to FindRequestService.findOne", async () => {
      expect.assertions(2);
      const requestId = uuidv4();
      const requestDto = { id: requestId, application: "Test App", status: "pending" };
      fetch.doMockOnceIf(/requests\/.*\.json/, () => mockApiResponse(requestDto));

      const serviceSpy = jest.spyOn(FindRequestService.prototype, "findOne");
      const worker = { port: { emit: jest.fn() } };
      const controller = new FindRequestController(worker, uuidv4(), defaultApiClientOptions());
      await controller.exec(requestId);

      expect(serviceSpy).toHaveBeenCalled();
      expect(serviceSpy).toHaveBeenCalledWith(requestId);
    });
  });
});
