//! Procedural macro `#[derive(MoTa)]`: sinh ham `mo_ta()` liet ke ten kieu va cac truong.
//! Macro thu tuc la mot chuong trinh Rust chay LUC BIEN DICH: nhan TokenStream, tra TokenStream.

use proc_macro::TokenStream;
use quote::quote;
use syn::{Data, DeriveInput, Fields, parse_macro_input};

#[proc_macro_derive(MoTa)]
pub fn derive_mo_ta(input: TokenStream) -> TokenStream {
    let ast = parse_macro_input!(input as DeriveInput);
    let ten = &ast.ident;
    let truong: Vec<String> = match &ast.data {
        Data::Struct(s) => match &s.fields {
            Fields::Named(f) => f.named.iter().map(|x| x.ident.as_ref().unwrap().to_string()).collect(),
            Fields::Unnamed(f) => (0..f.unnamed.len()).map(|i| i.to_string()).collect(),
            Fields::Unit => vec![],
        },
        _ => {
            return syn::Error::new_spanned(ten, "MoTa chi ho tro struct").to_compile_error().into();
        }
    };
    let mo_ta = format!("{} {{ {} }}", ten, truong.join(", "));
    let so_truong = truong.len();
    quote! {
        impl #ten {
            pub fn mo_ta() -> &'static str { #mo_ta }
            pub const SO_TRUONG: usize = #so_truong;
        }
    }
    .into()
}
