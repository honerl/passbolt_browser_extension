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
import CreateRequestController from "./createRequestController";
import CreateRequestService from "../../service/request/createRequestService";
import { defaultApiClientOptions } from "passbolt-styleguide/src/shared/lib/apiClient/apiClientOptions.test.data";
import { v4 as uuidv4 } from "uuid";

beforeEach(() => {
  jest.clearAllMocks();
  enableFetchMocks();
});

describe("CreateRequestController", () => {
  describe("::_exec", () => {
    it("should emit SUCCESS with the created request on success", async () => {
      expect.assertions(2);
      const requestData = { application: "Test App", reason: "Need for work" };
      const createdRequest = { id: uuidv4(), ...requestData, status: "pending" };
      fetch.doMockOnceIf(/requests\.json/, () => mockApiResponse(createdRequest));

      const worker = { port: { emit: jest.fn() } };
      const requestId = uuidv4();
      const controller = new CreateRequestController(worker, requestId, defaultApiClientOptions());
      await controller._exec(requestData);

      expect(worker.port.emit).toHaveBeenCalledWith(requestId, "SUCCESS", expect.objectContaining(createdRequest));
      expect(fetch).toHaveBeenCalledTimes(1);
    });

    it("should emit ERROR on failure", async () => {
      expect.assertions(2);
      fetch.doMockOnceIf(/requests\.json/, () => mockApiResponseError(400, "Bad Request"));

      const worker = { port: { emit: jest.fn() } };
      const requestId = uuidv4();
      const controller = new CreateRequestController(worker, requestId, defaultApiClientOptions());
      await controller._exec({ application: "", reason: "" });

      expect(worker.port.emit).toHaveBeenCalledWith(requestId, "ERROR", expect.anything());
      expect(fetch).toHaveBeenCalledTimes(1);
    });
  });

  describe("::exec", () => {
    it("should delegate to CreateRequestService.create", async () => {
      expect.assertions(2);
      const requestData = { application: "Test App", reason: "Need for work" };
      const createdRequest = { id: uuidv4(), ...requestData, status: "pending" };
      fetch.doMockOnceIf(/requests\.json/, () => mockApiResponse(createdRequest));

      const serviceSpy = jest.spyOn(CreateRequestService.prototype, "create");
      const worker = { port: { emit: jest.fn() } };
      const controller = new CreateRequestController(worker, uuidv4(), defaultApiClientOptions());
      await controller.exec(requestData);

      expect(serviceSpy).toHaveBeenCalled();
      expect(serviceSpy).toHaveBeenCalledWith(requestData);
    });
  });
});
