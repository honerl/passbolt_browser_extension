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
import UpdateRequestStatusService from "./updateRequestStatusService";
import { defaultApiClientOptions } from "passbolt-styleguide/src/shared/lib/apiClient/apiClientOptions.test.data";
import { v4 as uuidv4 } from "uuid";

beforeEach(() => {
  jest.clearAllMocks();
  enableFetchMocks();
});

describe("UpdateRequestStatusService", () => {
  describe("::updateStatus", () => {
    it("should patch a request status and return the DTO", async () => {
      expect.assertions(4);
      const requestId = uuidv4();
      const updatedRequest = { id: requestId, application: "Test App", status: "approved" };
      fetch.doMockOnceIf(/requests\/.*\.json/, () => mockApiResponse(updatedRequest));

      const service = new UpdateRequestStatusService(defaultApiClientOptions());
      const result = await service.updateStatus(requestId, "approved");

      expect(result).toStrictEqual(updatedRequest);
      expect(fetch).toHaveBeenCalledTimes(1);
      expect(fetch.mock.calls[0][1].method).toStrictEqual("PATCH");
      expect(fetch.mock.calls[0][1].body).toStrictEqual(JSON.stringify({ status: "approved" }));
    });

    it("should propagate 403 errors for invalid transitions", async () => {
      expect.assertions(1);
      fetch.doMockOnceIf(/requests\/.*\.json/, () => mockApiResponseError(403, "Forbidden"));

      const service = new UpdateRequestStatusService(defaultApiClientOptions());
      await expect(service.updateStatus(uuidv4(), "completed")).rejects.toThrow();
    });

    it("should propagate 404 errors for non-existent requests", async () => {
      expect.assertions(1);
      fetch.doMockOnceIf(/requests\/.*\.json/, () => mockApiResponseError(404, "Not Found"));

      const service = new UpdateRequestStatusService(defaultApiClientOptions());
      await expect(service.updateStatus(uuidv4(), "approved")).rejects.toThrow();
    });
  });
});
