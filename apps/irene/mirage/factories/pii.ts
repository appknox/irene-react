import { Factory } from 'miragejs';
import { faker } from '@faker-js/faker';

export default Factory.extend({
  id: (i) => i + 100 + 1,
  sources: () => faker.company.name(),

  // The serializer keys a pii record by its type, so two records that drew the
  // same one would be merged into a single record holding the later payload.
  type: (i: number) => `${faker.hacker.noun()}-${i + 1}`,

  pii_data: () => {
    return Array.from({ length: faker.number.int({ min: 1, max: 3 }) }).map(
      () => ({
        value: faker.lorem.word(),
        source: faker.helpers.arrayElement(['BINARY', 'API']),
        url: faker.internet.url(),
      })
    );
  },
  highlight: faker.datatype.boolean(),
});
