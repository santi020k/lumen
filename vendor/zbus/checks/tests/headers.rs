// Feed identical wire bytes to the two registry decoders used by the desktop backends.
use zbus5::zvariant::{serialized::Context, to_bytes, Value, LE};

fn decode5(bytes: &[u8]) -> Result<(u8, u32), String> {
    let data = zbus5::zvariant::serialized::Data::new(bytes, Context::new_dbus(LE, 0));
    let (header, _): (zbus5::message::Header<'_>, _) =
        data.deserialize().map_err(|error| error.to_string())?;
    Ok((
        header.primary().flags().bits(),
        header.reply_serial().map_or(0, |serial| serial.get()),
    ))
}

fn decode6(bytes: &[u8]) -> Result<(u8, u32), String> {
    let message = zbus6::Message::from_parts(
        bytes.to_vec(),
        #[cfg(unix)]
        &mut Vec::new(),
    )
    .map_err(|error| error.to_string())?;
    let header = message.header();
    Ok((
        header.primary().flags().bits(),
        header.reply_serial().map_or(0, |serial| serial.get()),
    ))
}

macro_rules! header_tests {
    ($bus:ident, $decoder:ident, $mask:expr) => {
        mod $bus {
            use super::{to_bytes, Context, Value, LE};
            fn decode(flags: u8, fields: Vec<(u8, Value<'_>)>) -> Result<(u8, u32), String> {
                let primary = (b'l', 2_u8, flags, 1_u8, 0_u32, 1_u32);
                let data = to_bytes(Context::new_dbus(LE, 0), &(primary, fields)).unwrap();
                let mut bytes = data.bytes().to_vec();
                bytes.resize(bytes.len().next_multiple_of(8), 0);
                super::$decoder(&bytes)
            }

            #[test]
            fn extensions_do_not_displace_known_fields() {
                for code in 10..=u8::MAX {
                    let fields = vec![
                        (code, Value::from("extension")),
                        (5, Value::from(42_u32)),
                        (code, Value::from(23_u64)),
                    ];
                    assert_eq!(decode(0, fields), Ok((0, 42)));
                }
            }

            #[test]
            fn flag_extensions_preserve_all_known_bits() {
                for flags in 0..=u8::MAX {
                    let fields = vec![(5, Value::from(42_u32))];
                    assert_eq!(decode(flags, fields), Ok((flags & $mask, 42)));
                }
            }

            #[test]
            fn reserved_code_and_invalid_known_values_still_fail() {
                assert!(decode(0, vec![(0, Value::from(42_u32))]).is_err());
                assert!(decode(0, vec![(5, Value::from("wrong type"))]).is_err());
                assert!(decode(0, vec![(5, Value::from(0_u32))]).is_err());
            }
        }
    };
}

// Version 5 drops unknown bits. Version 6 retains them for forwarding.
header_tests!(v5, decode5, 7);
header_tests!(v6, decode6, u8::MAX);
