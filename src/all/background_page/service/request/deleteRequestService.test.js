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
import DeleteRequestService from "./deleteRequestService";
import { defaultApiClientOptions } from "passbolt-styleguide/src/shared/lib/apiClient/apiClientOptions.test.data";
import { v4 as uuidv4 } from "uuid";

beforeEach(() => {
  jest.clearAllMocks();
  enableFetchMocks();
});

describe("DeleteRequestService", () => {
  describe("::delete", () => {
    it("should delete a request for a valid id", async () => {
      expect.assertions(2);
      const requestId = uuidv4();
      fetch.doMockOnceIf(/requests\/.*\.json/, () => mockApiResponse(null));

      const service = new DeleteRequestService(defaultApiClientOptions());
      await service.delete(requestId);

      expect(fetch).toHaveBeenCalledTimes(1);
      expect(fetch.mock.calls[0][0]).toContain(requestId);
    });

    it("should propagate 403 errors for unauthorized deletion", async () => {
      expect.assertions(1);
      fetch.doMockOnceIf(/requests\/.*\.json/, () => mockApiResponseError(403, "Forbidden"));

      const service = new DeleteRequestService(defaultApiClientOptions());
      await expect(service.delete(uuidv4())).rejects.toThrow();
    });

    it("should propagate 404 errors for non-existent requests", async () => {
      expect.assertions(1);
      fetch.doMockOnceIf(/requests\/.*\.json/, () => mockApiResponseError(404, "Not Found"));

      const service = new DeleteRequestService(defaultApiClientOptions());
      await expect(service.delete(uuidv4())).rejects.toThrow();
    });
  });
});
