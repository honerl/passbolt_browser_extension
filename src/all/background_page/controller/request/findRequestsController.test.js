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
import FindRequestsController from "./findRequestsController";
import FindRequestsService from "../../service/request/findRequestsService";
import { defaultApiClientOptions } from "passbolt-styleguide/src/shared/lib/apiClient/apiClientOptions.test.data";
import { v4 as uuidv4 } from "uuid";

beforeEach(() => {
  jest.clearAllMocks();
  enableFetchMocks();
});

describe("FindRequestsController", () => {
  describe("::_exec", () => {
    it("should emit SUCCESS with the result on success", async () => {
      expect.assertions(2);
      const requestsDto = [
        { id: uuidv4(), application: "App 1", status: "pending" },
        { id: uuidv4(), application: "App 2", status: "approved" },
      ];
      fetch.doMockOnceIf(/requests\.json/, () => mockApiResponse(requestsDto));

      const worker = { port: { emit: jest.fn() } };
      const requestId = uuidv4();
      const controller = new FindRequestsController(worker, requestId, defaultApiClientOptions());
      await controller._exec();

      expect(worker.port.emit).toHaveBeenCalledWith(requestId, "SUCCESS", expect.anything());
      expect(fetch).toHaveBeenCalledTimes(1);
    });

    it("should emit ERROR on failure", async () => {
      expect.assertions(2);
      fetch.doMockOnceIf(/requests\.json/, () => mockApiResponseError(500, "Internal Server Error"));

      const worker = { port: { emit: jest.fn() } };
      const requestId = uuidv4();
      const controller = new FindRequestsController(worker, requestId, defaultApiClientOptions());
      await controller._exec();

      expect(worker.port.emit).toHaveBeenCalledWith(requestId, "ERROR", expect.anything());
      expect(fetch).toHaveBeenCalledTimes(1);
    });
  });

  describe("::exec", () => {
    it("should delegate to FindRequestsService.findAll", async () => {
      expect.assertions(2);
      const requestsDto = [{ id: uuidv4(), application: "App 1", status: "pending" }];
      fetch.doMockOnceIf(/requests\.json/, () => mockApiResponse(requestsDto));

      const serviceSpy = jest.spyOn(FindRequestsService.prototype, "findAll");
      const worker = { port: { emit: jest.fn() } };
      const controller = new FindRequestsController(worker, uuidv4(), defaultApiClientOptions());
      await controller.exec();

      expect(serviceSpy).toHaveBeenCalled();
      expect(serviceSpy).toHaveBeenCalledWith(undefined);
    });

    it("should pass pagination options to the service", async () => {
      expect.assertions(1);
      const requestsDto = [{ id: uuidv4(), application: "App 1", status: "pending" }];
      fetch.doMockOnceIf(/requests\.json/, () => mockApiResponse(requestsDto));

      const serviceSpy = jest.spyOn(FindRequestsService.prototype, "findAll");
      const worker = { port: { emit: jest.fn() } };
      const controller = new FindRequestsController(worker, uuidv4(), defaultApiClientOptions());
      const pageOptions = { page: 1, limit: 10 };
      await controller.exec(pageOptions);

      expect(serviceSpy).toHaveBeenCalledWith(pageOptions);
    });
  });
});
