from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator
from pydantic.alias_generators import to_camel


class Model(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True, alias_generator=to_camel)


Identifier = Annotated[str, StringConstraints(min_length=1, max_length=180)]
Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=255)]
PageNumber = Annotated[int, Field(ge=1, le=30)]
Offset = Annotated[int, Field(ge=0, le=80_000)]


class Page(Model):
    number: PageNumber | None
    text: Annotated[str, Field(min_length=1, max_length=80_000)]


class Source(Model):
    id: Identifier
    title: Title
    kind: Literal["note", "pdf"]
    pages: Annotated[list[Page], Field(min_length=1, max_length=30)]

    @model_validator(mode="after")
    def check_pages(self):
        numbers = [page.number for page in self.pages]
        characters = sum(len(page.text) for page in self.pages)
        if self.kind == "note":
            if numbers != [None] or characters > 20_000:
                raise ValueError("Notes must have one unnumbered page of up to 20,000 characters.")
        elif None in numbers or len(set(numbers)) != len(numbers) or characters > 80_000:
            raise ValueError("PDF source pages must have unique page numbers and up to 80,000 characters.")
        return self


Sources = Annotated[list[Source], Field(max_length=3)]


def sources_by_id(sources: Sources):
    by_id = {source.id: source for source in sources}
    if len(by_id) != len(sources):
        raise ValueError("Source IDs must be unique.")
    return by_id


class Evidence(Model):
    id: Identifier
    source_id: Identifier
    source_title: Title
    page: PageNumber | None
    start: Offset
    end: Offset
    text: Annotated[str, Field(min_length=1, max_length=420)]


class Item(Model):
    id: Identifier
    text: Annotated[str, Field(min_length=1, max_length=420)]
    evidence: Evidence | None = None


Section = Annotated[list[Item], Field(max_length=5)]


class Draft(Model):
    goals: Section
    deliverables: Section
    dates: Section
    questions: Section


class Review(Model):
    draft: Draft
    sources: Sources
    chosen_date: Identifier | None
    rejected: Annotated[int, Field(ge=0)]
    load_ms: Annotated[int, Field(ge=0)]
    generation_ms: Annotated[int, Field(ge=0)]

    @model_validator(mode="after")
    def check_review(self):
        sources = sources_by_id(self.sources)
        if self.chosen_date is not None and self.chosen_date not in {item.id for item in self.draft.dates}:
            raise ValueError("The chosen date must identify a date candidate.")

        for section in (self.draft.goals, self.draft.deliverables, self.draft.dates, self.draft.questions):
            if len({item.id for item in section}) != len(section):
                raise ValueError("Item IDs must be unique within a section.")
            for item in section:
                citation = item.evidence
                if citation is None:
                    continue
                source = sources.get(citation.source_id)
                page = next((page for page in source.pages if page.number == citation.page), None) if source else None
                if page is None or source.title != citation.source_title or citation.end <= citation.start:
                    raise ValueError("Evidence must identify a valid source page and span.")

                # JavaScript stores excerpt offsets in UTF-16 code units.
                encoded = page.text.encode("utf-16-le", errors="surrogatepass")
                span = encoded[citation.start * 2:citation.end * 2]
                if (
                    citation.end * 2 > len(encoded)
                    or span != citation.text.encode("utf-16-le", errors="surrogatepass")
                    or citation.text != item.text
                ):
                    raise ValueError("Evidence must match the cited text exactly.")
        return self


class Snapshot(Model):
    schema_version: Literal[1]
    sources: Sources
    review: Review | None

    @model_validator(mode="after")
    def check_source_ids(self):
        sources_by_id(self.sources)
        return self


class NewProject(Model):
    title: Annotated[Title, Field(max_length=100)]
    snapshot: Snapshot


class NewRevision(Model):
    base_revision: Annotated[int, Field(ge=1)]
    snapshot: Snapshot
