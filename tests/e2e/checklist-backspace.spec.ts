import { test, expect } from "../fixtures/test-helpers";

test.describe("Checklist Backspace Navigation", () => {
  test("should navigate to previous item when backspacing empty content", async ({
    authenticatedPage,
    testContext,
    testPrisma,
  }) => {
    const boardName = testContext.getBoardName("Backspace Test Board");
    const board = await testPrisma.board.create({
      data: {
        name: boardName,
        description: testContext.prefix("Test board for backspace navigation"),
        createdBy: testContext.userId,
        organizationId: testContext.organizationId,
      },
    });

    const note = await testPrisma.note.create({
      data: {
        color: "#fef3c7",
        boardId: board.id,
        createdBy: testContext.userId,
      },
    });

    // Create multiple checklist items directly in database
    await testPrisma.checklistItem.createMany({
      data: [
        {
          id: testContext.prefix("item-1"),
          content: testContext.prefix("First item"),
          checked: false,
          order: 0,
          noteId: note.id,
        },
        {
          id: testContext.prefix("item-2"),
          content: testContext.prefix("Second item"),
          checked: false,
          order: 1,
          noteId: note.id,
        },
        {
          id: testContext.prefix("item-3"),
          content: testContext.prefix("Third item"),
          checked: false,
          order: 2,
          noteId: note.id,
        },
      ],
    });

    await authenticatedPage.goto(`/boards/${board.id}`);

    // Wait for the page to load and items to be visible
    await expect(authenticatedPage.getByText(testContext.prefix("First item"))).toBeVisible({ timeout: 10000 });
    await expect(authenticatedPage.getByText(testContext.prefix("Second item"))).toBeVisible();
    await expect(authenticatedPage.getByText(testContext.prefix("Third item"))).toBeVisible();

    // Click on the third item to start editing
    const thirdItemTextarea = authenticatedPage
      .locator("textarea")
      .filter({ hasText: testContext.prefix("Third item") });
    await thirdItemTextarea.click();

    // Clear the content by selecting all and deleting
    await thirdItemTextarea.press("Control+a");
    await thirdItemTextarea.press("Delete");

    // Press backspace on empty content - should navigate to previous item
    // Use the same textarea reference since we already have it
    await thirdItemTextarea.press("Backspace");

    // Wait for navigation to complete
    await authenticatedPage.waitForTimeout(1000);

    // Verify the third item is deleted
    await expect(authenticatedPage.getByText(testContext.prefix("Third item"))).not.toBeVisible();

    // Verify we're now editing the second item (cursor should be at the end)
    const secondItemTextarea = authenticatedPage
      .locator("textarea")
      .filter({ hasText: testContext.prefix("Second item") });
    await expect(secondItemTextarea).toBeFocused();

    // Verify the cursor is at the end of the second item's content
    await secondItemTextarea.press("Control+a");
    const selectedText = await secondItemTextarea.inputValue();
    expect(selectedText).toBe(testContext.prefix("Second item"));
  });

  test("should delete first item when backspacing empty content", async ({
    authenticatedPage,
    testContext,
    testPrisma,
  }) => {
    const boardName = testContext.getBoardName("First Item Delete Board");
    const board = await testPrisma.board.create({
      data: {
        name: boardName,
        description: testContext.prefix("Test board for first item deletion"),
        createdBy: testContext.userId,
        organizationId: testContext.organizationId,
      },
    });

    const note = await testPrisma.note.create({
      data: {
        color: "#fef3c7",
        boardId: board.id,
        createdBy: testContext.userId,
      },
    });

    // Create a single checklist item
    await testPrisma.checklistItem.create({
      data: {
        id: testContext.prefix("item-1"),
        content: testContext.prefix("Only item"),
        checked: false,
        order: 0,
        noteId: note.id,
      },
    });

    await authenticatedPage.goto(`/boards/${board.id}`);

    // Wait for the item to load
    await expect(authenticatedPage.getByText(testContext.prefix("Only item"))).toBeVisible({ timeout: 10000 });

    // Click on the item to start editing
    const itemTextarea = authenticatedPage
      .locator("textarea")
      .filter({ hasText: testContext.prefix("Only item") });
    await itemTextarea.click();

    // Clear the content
    await itemTextarea.press("Control+a");
    await itemTextarea.press("Delete");

    // Press backspace on empty content - should delete the item since it's the first (and only) item
    // Use the same textarea reference since we already have it
    await itemTextarea.press("Backspace");

    // Wait for deletion to complete
    await authenticatedPage.waitForTimeout(1000);

    // Verify the item is deleted
    await expect(authenticatedPage.getByText(testContext.prefix("Only item"))).not.toBeVisible();

    // Verify the new item input is now visible and focused
    const newItemInput = authenticatedPage.locator("textarea[placeholder='Start typing…']");
    await expect(newItemInput).toBeVisible();
    await expect(newItemInput).toBeFocused();
  });

  test("should not navigate when backspacing new item input", async ({
    authenticatedPage,
    testContext,
    testPrisma,
  }) => {
    const boardName = testContext.getBoardName("New Item Input Board");
    const board = await testPrisma.board.create({
      data: {
        name: boardName,
        description: testContext.prefix("Test board for new item input"),
        createdBy: testContext.userId,
        organizationId: testContext.organizationId,
      },
    });

    const note = await testPrisma.note.create({
      data: {
        color: "#fef3c7",
        boardId: board.id,
        createdBy: testContext.userId,
      },
    });

    // Create one checklist item
    await testPrisma.checklistItem.create({
      data: {
        id: testContext.prefix("item-1"),
        content: testContext.prefix("Existing item"),
        checked: false,
        order: 0,
        noteId: note.id,
      },
    });

    await authenticatedPage.goto(`/boards/${board.id}`);

    // Wait for the item to load
    await expect(authenticatedPage.getByText(testContext.prefix("Existing item"))).toBeVisible({ timeout: 10000 });

    // Click on the new item input (should be at the bottom)
    const newItemInput = authenticatedPage.locator("textarea[placeholder='Start typing…']");
    await newItemInput.click();
    await expect(newItemInput).toBeFocused();

    // Type some text
    await newItemInput.fill(testContext.prefix("New item text"));

    // Clear the text
    await newItemInput.press("Control+a");
    await newItemInput.press("Delete");

    // Press backspace on empty new item input - should not navigate, just clear
    await newItemInput.press("Backspace");

    // Wait a bit to ensure no navigation happens
    await authenticatedPage.waitForTimeout(300);

    // Verify the new item input is still focused and the existing item is still there
    await expect(newItemInput).toBeFocused();
    await expect(authenticatedPage.getByText(testContext.prefix("Existing item"))).toBeVisible();

    // Verify the new item input is empty
    const inputValue = await newItemInput.inputValue();
    expect(inputValue).toBe("");
  });
});
