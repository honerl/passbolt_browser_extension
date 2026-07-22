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
import FindRequestService from "./findRequestService";
import { defaultApiClientOptions } from "passbolt-styleguide/src/shared/lib/apiClient/apiClientOptions.test.data";
import { v4 as uuidv4 } from "uuid";

beforeEach(() => {
  jest.clearAllMocks();
  enableFetchMocks();
});

describe("FindRequestService", () => {
  describe("::findOne", () => {
    it("should return a request DTO for a valid id", async () => {
      expect.assertions(2);
      const requestId = uuidv4();
      const requestDto = { id: requestId, application: "Test App", status: "pending" };
      fetch.doMockOnceIf(/requests\/.*\.json/, () => mockApiResponse(requestDto));

      const service = new FindRequestService(defaultApiClientOptions());
      const result = await service.findOne(requestId);

      expect(result).toStrictEqual(requestDto);
      expect(fetch).toHaveBeenCalledTimes(1);
    });

    it("should propagate 404 errors for non-existent requests", async () => {
      expect.assertions(1);
      fetch.doMockOnceIf(/requests\/.*\.json/, () => mockApiResponseError(404, "Not Found"));

      const service = new FindRequestService(defaultApiClientOptions());
      await expect(service.findOne(uuidv4())).rejects.toThrow();
    });
  });
});
