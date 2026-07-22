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
import CreateRequestService from "./createRequestService";
import { defaultApiClientOptions } from "passbolt-styleguide/src/shared/lib/apiClient/apiClientOptions.test.data";
import { v4 as uuidv4 } from "uuid";

beforeEach(() => {
  jest.clearAllMocks();
  enableFetchMocks();
});

describe("CreateRequestService", () => {
  describe("::create", () => {
    it("should create a request and return the DTO", async () => {
      expect.assertions(2);
      const requestData = { application: "Test App", reason: "Need for work", machine_id: "machine-001" };
      const createdRequest = { id: uuidv4(), ...requestData, status: "pending" };
      fetch.doMockOnceIf(/requests\.json/, () => mockApiResponse(createdRequest));

      const service = new CreateRequestService(defaultApiClientOptions());
      const result = await service.create(requestData);

      expect(result).toStrictEqual(createdRequest);
      expect(fetch).toHaveBeenCalledTimes(1);
    });

    it("should propagate API errors", async () => {
      expect.assertions(1);
      fetch.doMockOnceIf(/requests\.json/, () => mockApiResponseError(400, "Bad Request"));

      const service = new CreateRequestService(defaultApiClientOptions());
      await expect(service.create({ application: "", reason: "" })).rejects.toThrow();
    });
  });
});
