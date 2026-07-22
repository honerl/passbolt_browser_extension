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
import { mockApiResponse } from "../../../../../test/mocks/mockApiResponse";
import FindRequestsService from "./findRequestsService";
import { defaultApiClientOptions } from "passbolt-styleguide/src/shared/lib/apiClient/apiClientOptions.test.data";
import PassboltResponseEntity from "passbolt-styleguide/src/shared/models/entity/apiService/PassboltResponseEntity";
import { v4 as uuidv4 } from "uuid";

beforeEach(() => {
  jest.clearAllMocks();
  enableFetchMocks();
});

describe("FindRequestsService", () => {
  describe("::findAll", () => {
    it("should return a PassboltResponseEntity with all requests", async () => {
      expect.assertions(3);
      const requestsDto = [
        { id: uuidv4(), application: "App 1", status: "pending" },
        { id: uuidv4(), application: "App 2", status: "approved" },
      ];
      fetch.doMockOnceIf(/requests\.json/, () => mockApiResponse(requestsDto));

      const service = new FindRequestsService(defaultApiClientOptions());
      const result = await service.findAll();

      expect(result).toBeInstanceOf(PassboltResponseEntity);
      expect(result.body).toHaveLength(2);
      expect(result.body).toStrictEqual(requestsDto);
    });

    it("should pass pagination options to the API service", async () => {
      expect.assertions(1);
      const requestsDto = [{ id: uuidv4(), application: "App 1", status: "pending" }];
      fetch.doMockOnceIf(/requests\.json/, () => mockApiResponse(requestsDto));

      const service = new FindRequestsService(defaultApiClientOptions());
      const pageOptions = { page: 1, limit: 10 };
      await service.findAll(pageOptions);

      expect(fetch).toHaveBeenCalledTimes(1);
    });
  });
});
