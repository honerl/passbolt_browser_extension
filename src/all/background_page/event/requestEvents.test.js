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
import { RequestEvents } from "./requestEvents";
import CreateRequestController from "../controller/request/createRequestController";
import FindRequestsController from "../controller/request/findRequestsController";
import FindRequestController from "../controller/request/findRequestController";
import UpdateRequestStatusController from "../controller/request/updateRequestStatusController";
import DeleteRequestController from "../controller/request/deleteRequestController";
import { defaultApiClientOptions } from "passbolt-styleguide/src/shared/lib/apiClient/apiClientOptions.test.data";

describe("RequestEvents", () => {
  let worker;
  let apiClientOptions;

  beforeEach(() => {
    jest.restoreAllMocks();
    worker = { port: { on: jest.fn() } };
    apiClientOptions = defaultApiClientOptions();
  });

  describe("::listen", () => {
    it("should register all five event handlers", () => {
      expect.assertions(5);
      RequestEvents.listen(worker, apiClientOptions);

      const registeredEvents = worker.port.on.mock.calls.map((call) => call[0]);
      expect(registeredEvents).toContain("passbolt.requests.create");
      expect(registeredEvents).toContain("passbolt.requests.find-all");
      expect(registeredEvents).toContain("passbolt.requests.find-one");
      expect(registeredEvents).toContain("passbolt.requests.update-status");
      expect(registeredEvents).toContain("passbolt.requests.delete");
    });

    it("should register exactly five event handlers", () => {
      expect.assertions(1);
      RequestEvents.listen(worker, apiClientOptions);
      expect(worker.port.on).toHaveBeenCalledTimes(5);
    });
  });

  describe("::passbolt.requests.create", () => {
    it("should create a CreateRequestController and call _exec", async () => {
      expect.assertions(2);
      const controllerExecSpy = jest.spyOn(CreateRequestController.prototype, "_exec").mockResolvedValue();
      RequestEvents.listen(worker, apiClientOptions);

      const createHandler = worker.port.on.mock.calls.find((call) => call[0] === "passbolt.requests.create")[1];
      const requestId = "test-request-id";
      const requestDto = { application: "Test App", reason: "Need for work" };
      await createHandler(requestId, requestDto);

      expect(controllerExecSpy).toHaveBeenCalled();
      expect(controllerExecSpy).toHaveBeenCalledWith(requestDto);
    });
  });

  describe("::passbolt.requests.find-all", () => {
    it("should create a FindRequestsController and call _exec", async () => {
      expect.assertions(2);
      const controllerExecSpy = jest.spyOn(FindRequestsController.prototype, "_exec").mockResolvedValue();
      RequestEvents.listen(worker, apiClientOptions);

      const findAllHandler = worker.port.on.mock.calls.find((call) => call[0] === "passbolt.requests.find-all")[1];
      const requestId = "test-request-id";
      const pageOptions = { page: 1, limit: 10 };
      await findAllHandler(requestId, pageOptions);

      expect(controllerExecSpy).toHaveBeenCalled();
      expect(controllerExecSpy).toHaveBeenCalledWith(pageOptions);
    });
  });

  describe("::passbolt.requests.find-one", () => {
    it("should create a FindRequestController and call _exec", async () => {
      expect.assertions(2);
      const controllerExecSpy = jest.spyOn(FindRequestController.prototype, "_exec").mockResolvedValue();
      RequestEvents.listen(worker, apiClientOptions);

      const findOneHandler = worker.port.on.mock.calls.find((call) => call[0] === "passbolt.requests.find-one")[1];
      const requestId = "test-request-id";
      const id = "test-id";
      await findOneHandler(requestId, id);

      expect(controllerExecSpy).toHaveBeenCalled();
      expect(controllerExecSpy).toHaveBeenCalledWith(id);
    });
  });

  describe("::passbolt.requests.update-status", () => {
    it("should create an UpdateRequestStatusController and call _exec", async () => {
      expect.assertions(2);
      const controllerExecSpy = jest.spyOn(UpdateRequestStatusController.prototype, "_exec").mockResolvedValue();
      RequestEvents.listen(worker, apiClientOptions);

      const updateStatusHandler = worker.port.on.mock.calls.find(
        (call) => call[0] === "passbolt.requests.update-status",
      )[1];
      const requestId = "test-request-id";
      const id = "test-id";
      const status = "approved";
      await updateStatusHandler(requestId, id, status);

      expect(controllerExecSpy).toHaveBeenCalled();
      expect(controllerExecSpy).toHaveBeenCalledWith(id, status);
    });
  });

  describe("::passbolt.requests.delete", () => {
    it("should create a DeleteRequestController and call _exec", async () => {
      expect.assertions(2);
      const controllerExecSpy = jest.spyOn(DeleteRequestController.prototype, "_exec").mockResolvedValue();
      RequestEvents.listen(worker, apiClientOptions);

      const deleteHandler = worker.port.on.mock.calls.find((call) => call[0] === "passbolt.requests.delete")[1];
      const requestId = "test-request-id";
      const id = "test-id";
      await deleteHandler(requestId, id);

      expect(controllerExecSpy).toHaveBeenCalled();
      expect(controllerExecSpy).toHaveBeenCalledWith(id);
    });
  });
});
