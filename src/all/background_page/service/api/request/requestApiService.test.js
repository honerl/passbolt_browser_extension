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
import { mockApiResponse } from "../../../../../../test/mocks/mockApiResponse";
import RequestApiService from "./requestApiService";
import { defaultApiClientOptions } from "passbolt-styleguide/src/shared/lib/apiClient/apiClientOptions.test.data";
import PassboltResponseEntity from "passbolt-styleguide/src/shared/models/entity/apiService/PassboltResponseEntity";
import { v4 as uuidv4 } from "uuid";

beforeEach(() => {
  jest.clearAllMocks();
  enableFetchMocks();
});

describe("RequestApiService", () => {
  describe("::constructor", () => {
    it("should instantiate with the correct resource name", () => {
      expect.assertions(1);
      expect(RequestApiService.RESOURCE_NAME).toBe("requests");
    });
  });

  describe("::get", () => {
    it("should return a request DTO for a valid id", async () => {
      expect.assertions(2);
      const requestId = uuidv4();
      const requestDto = { id: requestId, application: "Test App", status: "pending" };
      fetch.doMockOnceIf(/requests\/.*\.json/, () => mockApiResponse(requestDto));

      const service = new RequestApiService(defaultApiClientOptions());
      const result = await service.get(requestId);

      expect(result).toStrictEqual(requestDto);
      expect(fetch).toHaveBeenCalledTimes(1);
    });

    it("should throw a TypeError if the id is not a valid uuid", async () => {
      expect.assertions(1);
      const service = new RequestApiService(defaultApiClientOptions());
      await expect(service.get("not-a-uuid")).rejects.toThrow(TypeError);
    });
  });

  describe("::findAll", () => {
    it("should return a PassboltResponseEntity containing all requests", async () => {
      expect.assertions(3);
      const requestsDto = [
        { id: uuidv4(), application: "App 1", status: "pending" },
        { id: uuidv4(), application: "App 2", status: "approved" },
      ];
      fetch.doMockOnceIf(/requests\.json/, () => mockApiResponse(requestsDto));

      const service = new RequestApiService(defaultApiClientOptions());
      const response = await service.findAll();

      expect(response).toBeInstanceOf(PassboltResponseEntity);
      expect(response.body).toHaveLength(2);
      expect(response.body).toStrictEqual(requestsDto);
    });

    it("should pass pagination options to the API", async () => {
      expect.assertions(2);
      const requestsDto = [{ id: uuidv4(), application: "App 1", status: "pending" }];
      fetch.doMockOnceIf(/requests\.json/, () => mockApiResponse(requestsDto));

      const service = new RequestApiService(defaultApiClientOptions());
      const pageOptions = { page: 1, limit: 10, sorts: { "Requests.created": "desc" } };
      await service.findAll(null, null, pageOptions);

      const fetchCall = fetch.mock.calls[0][0];
      expect(fetchCall).toContain("page=1");
      expect(fetchCall).toContain("limit=10");
    });
  });

  describe("::create", () => {
    it("should create a request and return the response body", async () => {
      expect.assertions(2);
      const requestData = { application: "Test App", reason: "Need for work", machine_id: "machine-001" };
      const createdRequest = { id: uuidv4(), ...requestData, status: "pending" };
      fetch.doMockOnceIf(/requests\.json/, () => mockApiResponse(createdRequest));

      const service = new RequestApiService(defaultApiClientOptions());
      const result = await service.create(requestData);

      expect(result).toStrictEqual(createdRequest);
      expect(fetch).toHaveBeenCalledTimes(1);
    });

    it("should throw a TypeError if data is empty", async () => {
      expect.assertions(1);
      const service = new RequestApiService(defaultApiClientOptions());
      await expect(service.create(null)).rejects.toThrow(TypeError);
    });
  });

  describe("::update", () => {
    it("should patch a request status and return the response body", async () => {
      expect.assertions(5);
      const requestId = uuidv4();
      const updateData = { status: "approved" };
      const updatedRequest = { id: requestId, application: "Test App", status: "approved" };
      fetch.doMockOnceIf(/requests\/.*\.json/, () => mockApiResponse(updatedRequest));

      const service = new RequestApiService(defaultApiClientOptions());
      const result = await service.update(requestId, updateData);

      expect(result).toStrictEqual(updatedRequest);
      expect(fetch).toHaveBeenCalledTimes(1);
      expect(fetch.mock.calls[0][0]).toContain(`/requests/${requestId}.json`);
      expect(fetch.mock.calls[0][1].method).toStrictEqual("PATCH");
      expect(fetch.mock.calls[0][1].body).toStrictEqual(JSON.stringify(updateData));
    });

    it("should throw a TypeError if the id is not a valid uuid", async () => {
      expect.assertions(1);
      const service = new RequestApiService(defaultApiClientOptions());
      await expect(service.update("not-a-uuid", { status: "approved" })).rejects.toThrow(TypeError);
    });

    it("should throw a TypeError if data is empty", async () => {
      expect.assertions(1);
      const service = new RequestApiService(defaultApiClientOptions());
      await expect(service.update(uuidv4(), null)).rejects.toThrow(TypeError);
    });
  });

  describe("::delete", () => {
    it("should delete a request for a valid id", async () => {
      expect.assertions(2);
      const requestId = uuidv4();
      fetch.doMockOnceIf(/requests\/.*\.json/, () => mockApiResponse(null));

      const service = new RequestApiService(defaultApiClientOptions());
      await service.delete(requestId);

      expect(fetch).toHaveBeenCalledTimes(1);
      expect(fetch.mock.calls[0][0]).toContain(requestId);
    });

    it("should throw a TypeError if the id is not a valid uuid", async () => {
      expect.assertions(1);
      const service = new RequestApiService(defaultApiClientOptions());
      await expect(service.delete("not-a-uuid")).rejects.toThrow(TypeError);
    });
  });
});
