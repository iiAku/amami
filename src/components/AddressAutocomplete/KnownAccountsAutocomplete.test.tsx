import { mockContractContact, mockImplicitContact } from "@amami/core";
import { type AmamiStore, contactsActions, makeStore, networksActions } from "@amami/state";
import { GHOSTNET } from "@amami/tezos";
import { FormProvider, useForm } from "react-hook-form";

import { KnownAccountsAutocomplete } from "./KnownAccountsAutocomplete";
import { fireEvent, render, renderHook, screen, within } from "../../mocks/testUtils";

type FormFields = { destination: string };

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
});

describe("<KnownAccountsAutocomplete />", () => {
  it("returns all implicit contacts", () => {
    const contact1 = mockImplicitContact(1);
    const contact2 = mockImplicitContact(2);
    store.dispatch(contactsActions.upsert(contact1));
    store.dispatch(contactsActions.upsert(contact2));

    const view = renderHook(() => useForm<FormFields>({ defaultValues: { destination: "" } }), {
      store,
    });
    render(
      <FormProvider {...view.result.current}>
        <KnownAccountsAutocomplete allowUnknown inputName="destination" label="" />
      </FormProvider>,
      { store }
    );

    fireEvent.focus(screen.getByLabelText("destination"));
    const suggestions = within(screen.getByTestId("suggestions-list")).queryAllByRole("heading");
    expect(suggestions).toHaveLength(2);
    expect(suggestions[0]).toHaveAttribute("title", contact1.name);
    expect(suggestions[0]).toHaveTextContent(contact1.name);
    expect(suggestions[1]).toHaveAttribute("title", contact2.name);
    expect(suggestions[1]).toHaveTextContent(contact2.name);
  });

  it("returns contract contacts regardless of the selected network", () => {
    store.dispatch(networksActions.setCurrent(GHOSTNET));
    const contact1 = mockContractContact(0);
    const contact2 = mockContractContact(1);
    const contact3 = mockContractContact(2);
    store.dispatch(contactsActions.upsert(contact1));
    store.dispatch(contactsActions.upsert(contact2));
    store.dispatch(contactsActions.upsert(contact3));

    const view = renderHook(() => useForm<FormFields>({ defaultValues: { destination: "" } }), {
      store,
    });
    render(
      <FormProvider {...view.result.current}>
        <KnownAccountsAutocomplete allowUnknown inputName="destination" label="" />
      </FormProvider>,
      { store }
    );

    fireEvent.focus(screen.getByLabelText("destination"));
    const suggestions = within(screen.getByTestId("suggestions-list")).queryAllByRole("heading");
    expect(suggestions).toHaveLength(3);
    expect(suggestions[0]).toHaveAttribute("title", contact1.name);
    expect(suggestions[0]).toHaveTextContent(contact1.name);
    expect(suggestions[1]).toHaveAttribute("title", contact2.name);
    expect(suggestions[1]).toHaveTextContent(contact2.name);
    expect(suggestions[2]).toHaveAttribute("title", contact3.name);
    expect(suggestions[2]).toHaveTextContent(contact3.name);
  });
});
