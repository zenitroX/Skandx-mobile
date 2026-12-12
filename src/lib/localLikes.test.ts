import { toggleId } from './localLikes';

// Hoisted above the import by babel-jest.
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(() => Promise.resolve(null)),
  setItem: jest.fn(() => Promise.resolve()),
}));

describe('toggleId', () => {
  it('puts a new like first', () => {
    expect(toggleId(['a', 'b'], 'c', true)).toEqual(['c', 'a', 'b']);
  });

  it('moves an existing like to the front instead of duplicating it', () => {
    expect(toggleId(['a', 'b'], 'b', true)).toEqual(['b', 'a']);
  });

  it('removes an unlike and leaves the input untouched', () => {
    const list = ['a', 'b'];
    expect(toggleId(list, 'a', false)).toEqual(['b']);
    expect(list).toEqual(['a', 'b']);
  });
});
